import { NextResponse } from "next/server";
import {
  createPayPalOrdersController,
} from "@/lib/paypal/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { paypalDecimalToCents } from "@/lib/utils/currency";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const { orderId: paypalOrderId } = await params;
  const ordersController = createPayPalOrdersController();
  const admin = createSupabaseAdminClient();

  if (!ordersController || !admin) {
    return NextResponse.json(
      { error: "PayPal donation capture is not configured." },
      { status: 503 }
    );
  }

  const { data: donation, error: donationError } = await admin
    .from("donations")
    .select("id, request_id, amount_cents, currency, status")
    .eq("paypal_order_id", paypalOrderId)
    .maybeSingle();

  if (donationError) {
    return NextResponse.json({ error: "Unable to load donation." }, { status: 500 });
  }
  if (!donation) {
    return NextResponse.json({ error: "Donation record not found." }, { status: 404 });
  }
  if (donation.status === "completed") {
    return NextResponse.json({ status: "COMPLETED", donationId: donation.id });
  }
  if (donation.status !== "pending") {
    return NextResponse.json(
      { error: "This donation is no longer available for capture." },
      { status: 409 }
    );
  }

  try {
    const captureResponse = await ordersController.captureOrder({
      id: paypalOrderId,
      paypalRequestId: paypalOrderId,
      prefer: "return=representation",
    });
    const result = captureResponse.result;

    if (result?.status !== "COMPLETED" || result.purchaseUnits?.length !== 1) {
      return NextResponse.json(
        { error: "PayPal did not complete the donation." },
        { status: 400 }
      );
    }

    const purchaseUnit = result.purchaseUnits[0];
    const captures = purchaseUnit.payments?.captures;
    const capture = captures?.[0];
    const amountCents = capture?.amount?.value
      ? paypalDecimalToCents(capture.amount.value)
      : null;
    const currency = capture?.amount?.currencyCode;

    if (
      purchaseUnit.referenceId !== donation.request_id ||
      captures?.length !== 1 ||
      capture?.status !== "COMPLETED" ||
      !capture.id ||
      amountCents !== donation.amount_cents ||
      currency !== donation.currency
    ) {
      return NextResponse.json(
        { error: "Captured donation details do not match the recorded amount." },
        { status: 400 }
      );
    }

    const { data: settledDonationId, error: settlementError } = await admin.rpc(
      "settle_paypal_donation",
      {
        p_paypal_order_id: paypalOrderId,
        p_paypal_payment_id: capture.id,
        p_amount_cents: amountCents,
        p_currency: currency,
        p_donor_email: result.payer?.emailAddress ?? null,
      }
    );

    if (settlementError || !settledDonationId) {
      throw new Error(settlementError?.message ?? "Donation settlement failed.");
    }

    return NextResponse.json({
      status: "COMPLETED",
      donationId: settledDonationId,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Donation capture failed." },
      { status: 502 }
    );
  }
}
