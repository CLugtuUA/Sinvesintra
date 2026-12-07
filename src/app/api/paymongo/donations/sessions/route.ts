import { NextResponse } from "next/server";
import { z } from "zod";
import { createPayMongoCheckoutSession, getPayMongoConfig } from "@/lib/paymongo/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const createDonationBodySchema = z.object({
  amountCents: z.number().int().min(100).max(100000),
  requestId: z.string().uuid(),
});

export async function POST(request: Request) {
  const config = getPayMongoConfig();
  const admin = createSupabaseAdminClient();

  if (!config.isCheckoutConfigured || !config.isWebhookConfigured || !admin) {
    return NextResponse.json(
      { error: "GCash donations are not configured on the server." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = createDonationBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Choose an amount from PHP 1.00 to PHP 1,000.00." },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = supabase ? await supabase.auth.getUser() : { data: { user: null } };

  try {
    const session = await createPayMongoCheckoutSession({
      amountCents: parsed.data.amountCents,
      itemName: "Voluntary support for Sinvesintra",
      referenceNumber: parsed.data.requestId,
      successUrl: `${config.siteUrl}/payment/return?status=success`,
      cancelUrl: `${config.siteUrl}/payment/return?status=cancelled`,
    });

    const { error: donationError } = await admin.rpc("record_paymongo_donation", {
      p_request_id: parsed.data.requestId,
      p_paymongo_checkout_session_id: session.sessionId,
      p_user_id: user?.id ?? null,
      p_amount_cents: parsed.data.amountCents,
      p_currency: "PHP",
    });

    if (donationError) {
      console.error("Unable to record PayMongo donation checkout.", donationError);
      return NextResponse.json(
        { error: "Unable to securely record this donation." },
        { status: 500 }
      );
    }

    return NextResponse.json({ checkoutUrl: session.checkoutUrl });
  } catch (error) {
    console.error("PayMongo donation checkout creation failed.", error);
    return NextResponse.json(
      { error: "Unable to initialize GCash donation checkout." },
      { status: 502 }
    );
  }
}
