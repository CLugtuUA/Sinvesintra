import { NextResponse } from "next/server";
import { CheckoutPaymentIntent } from "@paypal/paypal-server-sdk";
import { z } from "zod";
import { createPayPalOrdersController } from "@/lib/paypal/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { centsToPayPalDecimal } from "@/lib/utils/currency";

const createOrderBodySchema = z.object({
  productId: z.string().uuid(),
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
  const {
    data: { user },
  } = supabase ? await supabase.auth.getUser() : { data: { user: null } };

  const { data: product, error: prodErr } = await admin
    .from("bookstore_products")
    .select("id, title, price_cents, currency, status")
    .eq("id", parsed.data.productId)
    .eq("status", "published")
    .maybeSingle();

  if (prodErr || !product) {
    return NextResponse.json({ error: "Edition not available." }, { status: 404 });
  }

  if (product.price_cents <= 0) {
    return NextResponse.json(
      { error: "Free editions do not require PayPal checkout." },
      { status: 400 }
    );
  }

  try {
    const paypalResponse = await ordersController.createOrder({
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

    const { data: insertedOrder, error: orderErr } = await admin
      .from("orders")
      .insert({
        user_id: user?.id ?? null,
        customer_email: user?.email ?? "pending-paypal@checkout",
        paypal_order_id: paypalOrderId,
        amount_total_cents: product.price_cents,
        currency: product.currency,
        status: "pending",
      })
      .select("id")
      .single();

    if (orderErr || !insertedOrder) {
      return NextResponse.json(
        { error: "Unable to record order initialization." },
        { status: 500 }
      );
    }

    await admin.from("order_items").insert({
      order_id: insertedOrder.id,
      product_id: product.id,
      unit_price_cents: product.price_cents,
    });

    return NextResponse.json({ paypalOrderId });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "PayPal order creation failed." },
      { status: 502 }
    );
  }
}
