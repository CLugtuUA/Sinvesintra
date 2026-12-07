import { NextResponse } from "next/server";
import { z } from "zod";
import { createPayMongoCheckoutSession, getPayMongoConfig } from "@/lib/paymongo/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const createCheckoutBodySchema = z.object({
  productId: z.string().uuid(),
  requestId: z.string().uuid(),
});

export async function POST(request: Request) {
  const config = getPayMongoConfig();
  const admin = createSupabaseAdminClient();

  if (!config.isCheckoutConfigured || !config.isWebhookConfigured || !admin) {
    return NextResponse.json(
      { error: "GCash checkout is not configured on the server." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = createCheckoutBodySchema.safeParse(body);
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
    return NextResponse.json(
      { error: "Sign in before purchasing an edition." },
      { status: 401 }
    );
  }
  if (!user.email) {
    return NextResponse.json(
      { error: "Your account must have an email address to purchase." },
      { status: 400 }
    );
  }

  const { data: product, error: productError } = await admin
    .from("bookstore_products")
    .select("id, slug, title, price_cents, currency, status, product_type")
    .eq("id", parsed.data.productId)
    .eq("status", "published")
    .maybeSingle();

  if (productError) {
    return NextResponse.json({ error: "Unable to load edition details." }, { status: 500 });
  }
  if (!product) {
    return NextResponse.json({ error: "Edition not available." }, { status: 404 });
  }
  if (
    product.currency !== "PHP" ||
    !Number.isSafeInteger(product.price_cents) ||
    product.price_cents < 100 ||
    product.price_cents > 10000000
  ) {
    return NextResponse.json(
      { error: "GCash checkout requires a PHP price between PHP 1 and PHP 100,000." },
      { status: 400 }
    );
  }

  try {
    const session = await createPayMongoCheckoutSession({
      amountCents: product.price_cents,
      itemName: product.title,
      referenceNumber: parsed.data.requestId,
      successUrl:
        product.product_type === "video"
          ? `${config.siteUrl}/visual-archive/${encodeURIComponent(product.slug)}?payment=success`
          : `${config.siteUrl}/payment/return?status=success`,
      cancelUrl:
        product.product_type === "video"
          ? `${config.siteUrl}/visual-archive/${encodeURIComponent(product.slug)}?payment=cancelled`
          : `${config.siteUrl}/payment/return?status=cancelled`,
    });

    const { error: orderError } = await admin.rpc("record_paymongo_order", {
      p_paymongo_checkout_session_id: session.sessionId,
      p_paymongo_request_id: parsed.data.requestId,
      p_user_id: user.id,
      p_customer_email: user.email,
      p_product_id: product.id,
      p_amount_total_cents: product.price_cents,
      p_currency: product.currency,
    });

    if (orderError) {
      console.error("Unable to record PayMongo bookstore checkout.", orderError);
      return NextResponse.json(
        { error: "Unable to securely record the GCash order." },
        { status: 500 }
      );
    }

    return NextResponse.json({ checkoutUrl: session.checkoutUrl });
  } catch (error) {
    console.error("PayMongo bookstore checkout creation failed.", error);
    return NextResponse.json(
      { error: "Unable to initialize GCash checkout." },
      { status: 502 }
    );
  }
}
