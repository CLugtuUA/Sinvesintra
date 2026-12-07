import { NextResponse } from "next/server";
import {
  createPayPalOrdersController,
  settlePayPalOrderAndGrantEntitlements,
} from "@/lib/paypal/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const { orderId: paypalOrderId } = await params;
  const ordersController = createPayPalOrdersController();
  const admin = createSupabaseAdminClient();

  if (!ordersController || !admin) {
    return NextResponse.json(
      { error: "PayPal capture is not configured." },
      { status: 503 }
    );
  }

  const { data: localOrder, error: orderErr } = await admin
    .from("orders")
    .select("id, amount_total_cents, currency, status")
    .eq("paypal_order_id", paypalOrderId)
    .maybeSingle();

  if (orderErr || !localOrder) {
    return NextResponse.json({ error: "Order record not found." }, { status: 404 });
  }

  async function issueSignedDownloadForOrder(orderId: string): Promise<string | null> {
    const { data: item } = await admin!
      .from("order_items")
      .select("product_id, bookstore_products(asset_storage_path)")
      .eq("order_id", orderId)
      .limit(1)
      .maybeSingle();

    const prod = item?.bookstore_products as unknown as {
      asset_storage_path: string | null;
    } | null;
    if (!prod?.asset_storage_path) return null;

    const { data: signed } = await admin!.storage
      .from("digital-editions")
      .createSignedUrl(prod.asset_storage_path, 300, { download: true });

    return signed?.signedUrl ?? null;
  }

  if (localOrder.status === "paid") {
    const downloadUrl = await issueSignedDownloadForOrder(localOrder.id);
    return NextResponse.json({
      status: "COMPLETED",
      orderId: localOrder.id,
      downloadUrl,
    });
  }

  try {
    const captureRes = await ordersController.captureOrder({
      id: paypalOrderId,
      prefer: "return=representation",
    });

    const result = captureRes.result;
    if (result?.status !== "COMPLETED") {
      return NextResponse.json(
        { error: `Unexpected PayPal status: ${result?.status ?? "UNKNOWN"}` },
        { status: 400 }
      );
    }

    const captureUnit = result.purchaseUnits?.[0]?.payments?.captures?.[0];
    const capturedValue = captureUnit?.amount?.value;
    const capturedCurrency = captureUnit?.amount?.currencyCode;

    if (capturedValue && capturedCurrency) {
      const capturedCents = Math.round(Number.parseFloat(capturedValue) * 100);
      if (
        capturedCents !== localOrder.amount_total_cents ||
        capturedCurrency !== localOrder.currency
      ) {
        return NextResponse.json(
          { error: "Captured amount mismatch." },
          { status: 400 }
        );
      }
    }

    await settlePayPalOrderAndGrantEntitlements({
      paypalOrderId,
      captureId: captureUnit?.id ?? null,
      payerEmail: result.payer?.emailAddress ?? null,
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
