import { NextResponse } from "next/server";
import { getPayMongoConfig, verifyPayMongoWebhookSignature } from "@/lib/paymongo/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

interface PayMongoPayment {
  id?: string;
  attributes?: {
    amount?: number;
    currency?: string;
    status?: string;
    billing?: {
      email?: string;
    };
  };
}

interface PayMongoWebhookEvent {
  data?: {
    type?: string;
    data?: {
      id?: string;
      attributes?: {
        payments?: PayMongoPayment[];
      };
    };
  };
}

export async function POST(request: Request) {
  const config = getPayMongoConfig();
  if (!config.isWebhookConfigured) {
    return NextResponse.json(
      { error: "PayMongo webhook is not configured." },
      { status: 503 }
    );
  }

  const rawBody = await request.text();
  if (!verifyPayMongoWebhookSignature(request.headers, rawBody)) {
    return NextResponse.json(
      { error: "Invalid PayMongo webhook signature." },
      { status: 401 }
    );
  }

  let event: PayMongoWebhookEvent;
  try {
    event = JSON.parse(rawBody) as PayMongoWebhookEvent;
  } catch {
    return NextResponse.json({ error: "Malformed JSON." }, { status: 400 });
  }

  if (event.data?.type !== "checkout_session.payment.paid") {
    return NextResponse.json({ received: true, ignored: true });
  }

  const session = event.data.data;
  const payment = session?.attributes?.payments?.find(
    (candidate) => candidate.attributes?.status === "paid"
  );
  const paymentAttributes = payment?.attributes;
  if (
    !session?.id ||
    !payment?.id ||
    !paymentAttributes ||
    !Number.isSafeInteger(paymentAttributes.amount) ||
    !paymentAttributes.currency
  ) {
    return NextResponse.json(
      { error: "PayMongo paid event is missing settlement details." },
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

  try {
    const [orderResult, donationResult] = await Promise.all([
      admin
        .from("orders")
        .select("paymongo_checkout_session_id")
        .eq("paymongo_checkout_session_id", session.id)
        .maybeSingle(),
      admin
        .from("donations")
        .select("paymongo_checkout_session_id")
        .eq("paymongo_checkout_session_id", session.id)
        .maybeSingle(),
    ]);

    if (orderResult.error) throw new Error(orderResult.error.message);
    if (donationResult.error) throw new Error(donationResult.error.message);
    if (orderResult.data && donationResult.data) {
      throw new Error("PayMongo session is associated with multiple records.");
    }

    if (orderResult.data) {
      const { error } = await admin.rpc("settle_paymongo_order", {
        p_paymongo_checkout_session_id: session.id,
        p_paymongo_payment_id: payment.id,
        p_payer_email: paymentAttributes.billing?.email ?? null,
        p_amount_total_cents: paymentAttributes.amount,
        p_currency: paymentAttributes.currency,
        p_raw_payload: event,
      });
      if (error) throw new Error(error.message);
    } else if (donationResult.data) {
      const { error } = await admin.rpc("settle_paymongo_donation", {
        p_paymongo_checkout_session_id: session.id,
        p_paymongo_payment_id: payment.id,
        p_amount_cents: paymentAttributes.amount,
        p_currency: paymentAttributes.currency,
        p_donor_email: paymentAttributes.billing?.email ?? null,
      });
      if (error) throw new Error(error.message);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error(
      "PayMongo webhook settlement failed.",
      error instanceof Error ? error.message : error
    );
    return NextResponse.json(
      { error: "PayMongo event processing failed; delivery may be retried." },
      { status: 500 }
    );
  }
}
