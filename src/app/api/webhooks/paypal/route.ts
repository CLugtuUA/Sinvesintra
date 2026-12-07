import { NextResponse } from "next/server";
import {
  settlePayPalOrderAndGrantEntitlements,
  verifyPayPalWebhookSignature,
} from "@/lib/paypal/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { paypalDecimalToCents } from "@/lib/utils/currency";

interface PayPalWebhookEvent {
  id?: string;
  event_type?: string;
  resource?: {
    id?: string;
    status?: string;
    billing_agreement_id?: string;
    amount?: {
      value?: string;
      currency_code?: string;
      total?: string;
      currency?: string;
    };
    payer?: {
      email_address?: string;
    };
    subscriber?: {
      email_address?: string;
    };
    supplementary_data?: {
      related_ids?: {
        order_id?: string;
        capture_id?: string;
      };
    };
  };
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const isValid = await verifyPayPalWebhookSignature(request.headers, rawBody);

  if (!isValid) {
    return NextResponse.json(
      { error: "Invalid PayPal webhook signature." },
      { status: 401 }
    );
  }

  let event: PayPalWebhookEvent;
  try {
    event = JSON.parse(rawBody) as PayPalWebhookEvent;
  } catch {
    return NextResponse.json({ error: "Malformed JSON." }, { status: 400 });
  }

  const eventId = event.id?.trim();
  const eventType = event.event_type?.trim();
  if (!eventId || !eventType) {
    return NextResponse.json(
      { error: "PayPal event ID and type are required." },
      { status: 400 }
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Payment event storage is unavailable." },
      { status: 503 }
    );
  }

  const resource = event.resource;
  const relatedIds = resource?.supplementary_data?.related_ids;
  const paypalOrderId = relatedIds?.order_id ?? null;
  const captureId =
    relatedIds?.capture_id ??
    (eventType === "PAYMENT.CAPTURE.COMPLETED" ||
    eventType === "PAYMENT.CAPTURE.REVERSED"
      ? resource?.id
      : null) ??
    null;

  const { data: claimed, error: claimError } = await admin.rpc(
    "claim_paypal_webhook_event",
    {
      p_paypal_event_id: eventId,
      p_event_type: eventType,
      p_resource_id: resource?.id ?? null,
    }
  );

  if (claimError) {
    return NextResponse.json(
      { error: "Unable to record PayPal event for processing." },
      { status: 500 }
    );
  }
  if (!claimed) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  try {
    let completionStatus: "processed" | "ignored" = "ignored";

    if (eventType === "PAYMENT.CAPTURE.COMPLETED" && paypalOrderId) {
      const [orderResult, donationResult] = await Promise.all([
        admin
          .from("orders")
          .select("paypal_order_id")
          .eq("paypal_order_id", paypalOrderId)
          .maybeSingle(),
        admin
          .from("donations")
          .select("paypal_order_id")
          .eq("paypal_order_id", paypalOrderId)
          .maybeSingle(),
      ]);

      if (orderResult.error) throw new Error(orderResult.error.message);
      if (donationResult.error) throw new Error(donationResult.error.message);

      const amountValue = resource?.amount?.value ?? resource?.amount?.total;
      const currency = resource?.amount?.currency_code ?? resource?.amount?.currency;
      const amountTotalCents = amountValue
        ? paypalDecimalToCents(amountValue)
        : null;

      if (orderResult.data && resource?.id && amountTotalCents !== null && currency) {
        await settlePayPalOrderAndGrantEntitlements({
          paypalOrderId,
          captureId: resource.id,
          payerEmail: resource.payer?.email_address ?? null,
          amountTotalCents,
          currency,
          rawPayload: event as Record<string, unknown>,
        });
        completionStatus = "processed";
      } else if (
        donationResult.data &&
        resource?.id &&
        amountTotalCents !== null &&
        currency
      ) {
        const { error: settleError } = await admin.rpc("settle_paypal_donation", {
          p_paypal_order_id: paypalOrderId,
          p_paypal_payment_id: resource.id,
          p_amount_cents: amountTotalCents,
          p_currency: currency,
          p_donor_email: resource.payer?.email_address ?? null,
        });
        if (settleError) throw new Error(settleError.message);
        completionStatus = "processed";
      } else if (orderResult.data || donationResult.data) {
        throw new Error("PayPal capture event is missing settlement details.");
      }
    } else if (
      (eventType === "PAYMENT.CAPTURE.REFUNDED" ||
        eventType === "PAYMENT.CAPTURE.REVERSED") &&
      (captureId || paypalOrderId)
    ) {
      if (captureId) {
        const { data: donation, error: donationLookupError } = await admin
          .from("donations")
          .select("id")
          .eq("paypal_payment_id", captureId)
          .maybeSingle();

        if (donationLookupError) throw new Error(donationLookupError.message);

        if (donation) {
          const { error: donationRefundError } = await admin.rpc(
            "refund_paypal_donation",
            { p_paypal_payment_id: captureId }
          );
          if (donationRefundError) throw new Error(donationRefundError.message);
          completionStatus = "processed";
        } else {
          const { data: orderId, error: refundError } = await admin.rpc(
            "refund_paypal_order",
            {
              p_capture_id: captureId,
              p_paypal_order_id: paypalOrderId,
            }
          );

          if (refundError) throw new Error(refundError.message);
          if (orderId) completionStatus = "processed";
        }
      } else if (paypalOrderId) {
        const { data: orderId, error: refundError } = await admin.rpc(
          "refund_paypal_order",
          { p_capture_id: null, p_paypal_order_id: paypalOrderId }
        );
        if (refundError) throw new Error(refundError.message);
        if (orderId) completionStatus = "processed";
      }
    } else if (
      eventType === "BILLING.SUBSCRIPTION.ACTIVATED" ||
      eventType === "BILLING.SUBSCRIPTION.SUSPENDED" ||
      eventType === "BILLING.SUBSCRIPTION.CANCELLED" ||
      eventType === "BILLING.SUBSCRIPTION.EXPIRED"
    ) {
      const subscriptionStatus = {
        "BILLING.SUBSCRIPTION.ACTIVATED": "active",
        "BILLING.SUBSCRIPTION.SUSPENDED": "suspended",
        "BILLING.SUBSCRIPTION.CANCELLED": "cancelled",
        "BILLING.SUBSCRIPTION.EXPIRED": "expired",
      }[eventType];

      if (resource?.id && subscriptionStatus) {
        const { data: subscriptionId, error: subscriptionError } = await admin.rpc(
          "update_paypal_donation_subscription",
          {
            p_paypal_subscription_id: resource.id,
            p_status: subscriptionStatus,
            p_donor_email: resource.subscriber?.email_address ?? null,
          }
        );
        if (subscriptionError) throw new Error(subscriptionError.message);
        if (subscriptionId) completionStatus = "processed";
      }
    } else if (eventType === "PAYMENT.SALE.COMPLETED") {
      const subscriptionId = resource?.billing_agreement_id;
      const paymentId = resource?.id;
      const amountValue = resource?.amount?.value ?? resource?.amount?.total;
      const currency = resource?.amount?.currency_code ?? resource?.amount?.currency;

      if (subscriptionId && paymentId) {
        if (!amountValue || !currency) {
          throw new Error("PayPal recurring payment is missing amount details.");
        }
        const amountCents = paypalDecimalToCents(amountValue);
        if (amountCents === null) {
          throw new Error("PayPal recurring payment contains an invalid amount.");
        }
        const { data: donationId, error: recurringDonationError } = await admin.rpc(
          "record_paypal_recurring_donation",
          {
            p_paypal_subscription_id: subscriptionId,
            p_paypal_payment_id: paymentId,
            p_amount_cents: amountCents,
            p_currency: currency,
            p_donor_email: resource.payer?.email_address ?? null,
          }
        );
        if (recurringDonationError) throw new Error(recurringDonationError.message);
        if (donationId) completionStatus = "processed";
      }
    } else if (
      (eventType === "PAYMENT.SALE.REFUNDED" ||
        eventType === "PAYMENT.SALE.REVERSED") &&
      resource?.id
    ) {
      const { data: donation, error: donationLookupError } = await admin
        .from("donations")
        .select("id")
        .eq("paypal_payment_id", resource.id)
        .maybeSingle();

      if (donationLookupError) throw new Error(donationLookupError.message);

      if (donation) {
        const { error: donationRefundError } = await admin.rpc(
          "refund_paypal_donation",
          { p_paypal_payment_id: resource.id }
        );
        if (donationRefundError) throw new Error(donationRefundError.message);
        completionStatus = "processed";
      }
    }

    const { error: finishError } = await admin.rpc(
      "finish_paypal_webhook_event",
      {
        p_paypal_event_id: eventId,
        p_status: completionStatus,
      }
    );

    if (finishError) throw new Error(finishError.message);
    return NextResponse.json({ received: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "PayPal event processing failed.";
    const { error: failError } = await admin.rpc("fail_paypal_webhook_event", {
      p_paypal_event_id: eventId,
      p_error: message,
    });

    if (failError) {
      console.error("Unable to record failed PayPal webhook processing.", failError);
    }
    console.error("PayPal webhook event processing failed.", message);
    return NextResponse.json(
      { error: "PayPal event processing failed; delivery may be retried." },
      { status: 500 }
    );
  }
}
