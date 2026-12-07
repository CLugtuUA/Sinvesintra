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
    amount?: {
      value?: string;
      currency_code?: string;
    };
    payer?: {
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
      const { data: order, error: orderError } = await admin
        .from("orders")
        .select("paypal_order_id")
        .eq("paypal_order_id", paypalOrderId)
        .maybeSingle();

      if (orderError) throw new Error(orderError.message);

      if (order && resource?.id && resource.amount?.value && resource.amount.currency_code) {
        const amountTotalCents = paypalDecimalToCents(resource.amount.value);
        if (amountTotalCents === null) {
          throw new Error("PayPal capture event contains an invalid amount.");
        }

        await settlePayPalOrderAndGrantEntitlements({
          paypalOrderId,
          captureId: resource.id,
          payerEmail: resource.payer?.email_address ?? null,
          amountTotalCents,
          currency: resource.amount.currency_code,
          rawPayload: event as Record<string, unknown>,
        });
        completionStatus = "processed";
      } else if (order) {
        throw new Error("PayPal capture event is missing settlement details.");
      }
    } else if (
      (eventType === "PAYMENT.CAPTURE.REFUNDED" ||
        eventType === "PAYMENT.CAPTURE.REVERSED") &&
      (captureId || paypalOrderId)
    ) {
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
