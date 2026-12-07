import { NextResponse } from "next/server";
import { CheckoutPaymentIntent } from "@paypal/paypal-server-sdk";
import { z } from "zod";
import { createPayPalOrdersController } from "@/lib/paypal/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { centsToPayPalDecimal } from "@/lib/utils/currency";

const createOrderBodySchema = z.object({
  productId: z.string().uuid(),
  requestId: z.string().uuid(),
});

export async function POST(request: Request) {
  const ordersController = createPayPalOrdersController();
  const admin = createSupabaseAdminClient();

  if (!ordersController || !admin) {
    return NextResponse.json(
      { error: "PayPal checkout is not configured on the server." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = createOrderBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid product identifier." }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Authentication service unavailable." }, { status: 503 });
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Sign in before purchasing an edition." }, { status: 401 });
  }

  if (!user.email) {
    return NextResponse.json(
      { error: "Your account must have an email address to purchase." },
      { status: 400 }
    );
  }

  const { data: product, error: prodErr } = await admin
    .from("bookstore_products")
    .select("id, title, price_cents, currency, status")
    .eq("id", parsed.data.productId)
    .eq("status", "published")
    .maybeSingle();

  if (prodErr) {
    return NextResponse.json({ error: "Unable to load edition details." }, { status: 500 });
  }
  if (!product) {
    return NextResponse.json({ error: "Edition not available." }, { status: 404 });
  }

  if (!Number.isSafeInteger(product.price_cents) || product.price_cents <= 0) {
    return NextResponse.json(
      { error: "Free editions do not require PayPal checkout." },
      { status: 400 }
    );
  }
  if (!/^[A-Z]{3}$/.test(product.currency)) {
    return NextResponse.json({ error: "Edition currency is not supported." }, { status: 400 });
  }

  try {
    const paypalResponse = await ordersController.createOrder({
      paypalRequestId: parsed.data.requestId,
      body: {
        intent: CheckoutPaymentIntent.Capture,
        purchaseUnits: [
          {
            referenceId: product.id,
            description: product.title.slice(0, 127),
            amount: {
              currencyCode: product.currency,
              value: centsToPayPalDecimal(product.price_cents),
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

    const { error: orderErr } = await admin.rpc("record_paypal_order", {
      p_paypal_order_id: paypalOrderId,
      p_paypal_request_id: parsed.data.requestId,
      p_user_id: user.id,
      p_customer_email: user.email,
      p_product_id: product.id,
      p_amount_total_cents: product.price_cents,
      p_currency: product.currency,
    });

    if (orderErr) {
      return NextResponse.json(
        { error: "Unable to securely record the PayPal order." },
        { status: 500 }
      );
    }

    return NextResponse.json({ paypalOrderId });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "PayPal order creation failed." },
      { status: 502 }
    );
  }
}
