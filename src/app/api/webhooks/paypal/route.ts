import { NextResponse } from "next/server";
import {
  settlePayPalOrderAndGrantEntitlements,
  verifyPayPalWebhookSignature,
} from "@/lib/paypal/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

interface PayPalWebhookEvent {
  event_type?: string;
  resource?: {
    id?: string;
    supplementary_data?: {
      related_ids?: {
        order_id?: string;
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

  const eventType = event.event_type ?? "";
  const relatedOrderId = event.resource?.supplementary_data?.related_ids?.order_id;
  const captureId = event.resource?.id ?? null;

  if (eventType === "PAYMENT.CAPTURE.COMPLETED" && relatedOrderId) {
    try {
      await settlePayPalOrderAndGrantEntitlements({
        paypalOrderId: relatedOrderId,
        captureId,
        rawPayload: event as unknown as Record<string, unknown>,
      });
    } catch {
      // Order may belong to an external checkout; acknowledge safely
    }
  } else if (
    (eventType === "PAYMENT.CAPTURE.REFUNDED" ||
      eventType === "PAYMENT.CAPTURE.REVERSED") &&
    captureId
  ) {
    const admin = createSupabaseAdminClient();
    if (admin) {
      const { data: order } = await admin
        .from("orders")
        .update({ status: "refunded" })
        .eq("paypal_capture_id", captureId)
        .select("id")
        .maybeSingle();

      if (order) {
        await admin.from("entitlements").delete().eq("order_id", order.id);
      }
    }
  }

  return NextResponse.json({ received: true });
}
