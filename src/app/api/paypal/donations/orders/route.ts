import { NextResponse } from "next/server";
import { CheckoutPaymentIntent } from "@paypal/paypal-server-sdk";
import { z } from "zod";
import { createPayPalOrdersController } from "@/lib/paypal/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { centsToPayPalDecimal } from "@/lib/utils/currency";

const donationOrderBodySchema = z.object({
  amountCents: z.number().int().min(100).max(100000),
  requestId: z.string().uuid(),
  currency: z.string().regex(/^[A-Z]{3}$/).default("USD"),
});

export async function POST(request: Request) {
  const ordersController = createPayPalOrdersController();
  const admin = createSupabaseAdminClient();

  if (!ordersController || !admin) {
    return NextResponse.json(
      { error: "PayPal donations are not configured on the server." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = donationOrderBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Choose an amount from $1.00 to $1,000.00." },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = supabase ? await supabase.auth.getUser() : { data: { user: null } };

  try {
    const paypalResponse = await ordersController.createOrder({
      paypalRequestId: parsed.data.requestId,
      body: {
        intent: CheckoutPaymentIntent.Capture,
        purchaseUnits: [
          {
            referenceId: parsed.data.requestId,
            description: "Voluntary support for Sinvesintra",
            amount: {
              currencyCode: parsed.data.currency,
              value: centsToPayPalDecimal(parsed.data.amountCents),
            },
          },
        ],
      },
      prefer: "return=representation",
    });

    const paypalOrderId = paypalResponse.result?.id;
    if (!paypalOrderId) {
      return NextResponse.json(
        { error: "PayPal did not return an order ID." },
        { status: 502 }
      );
    }

    const { error: donationError } = await admin.rpc("record_paypal_donation", {
      p_request_id: parsed.data.requestId,
      p_paypal_order_id: paypalOrderId,
      p_user_id: user?.id ?? null,
      p_amount_cents: parsed.data.amountCents,
      p_currency: parsed.data.currency,
    });

    if (donationError) {
      return NextResponse.json(
        { error: "Unable to securely record this donation." },
        { status: 500 }
      );
    }

    return NextResponse.json({ paypalOrderId });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "PayPal order creation failed." },
      { status: 502 }
    );
  }
}
