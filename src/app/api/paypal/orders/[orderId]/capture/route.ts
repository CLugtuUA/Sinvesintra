import { NextResponse } from "next/server";
import {
  createPayPalOrdersController,
  settlePayPalOrderAndGrantEntitlements,
} from "@/lib/paypal/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { paypalDecimalToCents } from "@/lib/utils/currency";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const { orderId: paypalOrderId } = await params;
  const ordersController = createPayPalOrdersController();
  const admin = createSupabaseAdminClient();
  const supabase = await createSupabaseServerClient();

  if (!ordersController || !admin || !supabase) {
    return NextResponse.json(
      { error: "PayPal capture is not configured on the server." },
      { status: 503 }
    );
  }
  const db = admin;

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Sign in to complete this purchase." }, { status: 401 });
  }

  const { data: localOrder, error: orderErr } = await db
    .from("orders")
    .select("id, user_id, amount_total_cents, currency, status")
    .eq("paypal_order_id", paypalOrderId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (orderErr) {
    return NextResponse.json({ error: "Unable to load payment order." }, { status: 500 });
  }
  if (!localOrder) {
    return NextResponse.json({ error: "Order record not found." }, { status: 404 });
  }

  async function issueSignedDownloadForOrder(orderId: string): Promise<string | null> {
    const { data: item, error: itemError } = await db
      .from("order_items")
      .select("product_id")
      .eq("order_id", orderId)
      .limit(1)
      .maybeSingle();

    if (itemError) throw new Error(itemError.message);
    if (!item) throw new Error("Order has no recorded edition.");

    const { data: product, error: productError } = await db
      .from("bookstore_products")
      .select("asset_storage_path, product_type")
      .eq("id", item.product_id)
      .maybeSingle();

    if (productError) throw new Error(productError.message);
    if (product?.product_type === "video") return null;
    if (!product?.asset_storage_path) return null;

    const { data: signed, error: signedError } = await db.storage
      .from("digital-editions")
      .createSignedUrl(product.asset_storage_path, 300, { download: true });

    if (signedError) throw new Error(signedError.message);
    return signed.signedUrl;
  }

  if (localOrder.status === "paid") {
    try {
      const downloadUrl = await issueSignedDownloadForOrder(localOrder.id);
      return NextResponse.json({
        status: "COMPLETED",
        orderId: localOrder.id,
        downloadUrl,
      });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Unable to prepare the download." },
        { status: 500 }
      );
    }
  }

  if (localOrder.status !== "pending") {
    return NextResponse.json(
      { error: "This payment order is no longer available for capture." },
      { status: 409 }
    );
  }

  const { data: orderItem, error: itemError } = await db
    .from("order_items")
    .select("product_id")
    .eq("order_id", localOrder.id)
    .limit(1)
    .maybeSingle();

  if (itemError) {
    return NextResponse.json({ error: "Unable to load payment items." }, { status: 500 });
  }
  if (!orderItem) {
    return NextResponse.json({ error: "Order has no recorded edition." }, { status: 409 });
  }

  try {
    const captureRes = await ordersController.captureOrder({
      id: paypalOrderId,
      paypalRequestId: paypalOrderId,
      prefer: "return=representation",
    });

    const result = captureRes.result;
    if (result?.status !== "COMPLETED" || result.purchaseUnits?.length !== 1) {
      return NextResponse.json(
        { error: `Unexpected PayPal status: ${result?.status ?? "UNKNOWN"}` },
        { status: 400 }
      );
    }

    const purchaseUnit = result.purchaseUnits[0];
    const captureUnits = purchaseUnit.payments?.captures;
    const captureUnit = captureUnits?.[0];
    const capturedValue = captureUnit?.amount?.value;
    const capturedCurrency = captureUnit?.amount?.currencyCode;
    const capturedCents = capturedValue
      ? paypalDecimalToCents(capturedValue)
      : null;

    if (
      purchaseUnit.referenceId !== orderItem.product_id ||
      captureUnits?.length !== 1 ||
      captureUnit?.status !== "COMPLETED" ||
      !captureUnit.id ||
      capturedCents === null ||
      !capturedCurrency ||
      capturedCents !== localOrder.amount_total_cents ||
      capturedCurrency !== localOrder.currency
    ) {
      return NextResponse.json({ error: "Captured payment details do not match the order." }, { status: 400 });
    }

    await settlePayPalOrderAndGrantEntitlements({
      paypalOrderId,
      captureId: captureUnit.id,
      payerEmail: result.payer?.emailAddress ?? null,
      amountTotalCents: capturedCents,
      currency: capturedCurrency,
      rawPayload: result,
    });

    const downloadUrl = await issueSignedDownloadForOrder(localOrder.id);
    return NextResponse.json({
      status: "COMPLETED",
      orderId: localOrder.id,
      downloadUrl,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Capture failed." },
      { status: 502 }
    );
  }
}
