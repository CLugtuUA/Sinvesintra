import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createPayPalSubscriptionsController,
  getPayPalConfig,
} from "@/lib/paypal/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { centsToPayPalDecimal } from "@/lib/utils/currency";

const donationSubscriptionBodySchema = z.object({
  amountCents: z.number().int().min(100).max(100000),
  requestId: z.string().uuid(),
});

export async function POST(request: Request) {
  const config = getPayPalConfig();
  const subscriptionsController = createPayPalSubscriptionsController();
  const admin = createSupabaseAdminClient();

  if (
    !subscriptionsController ||
    !admin ||
    !config.donationPlanId ||
    !config.webhookId
  ) {
    return NextResponse.json(
      { error: "Monthly donations are not configured on the server." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = donationSubscriptionBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Choose a monthly amount from $1.00 to $1,000.00." },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = supabase ? await supabase.auth.getUser() : { data: { user: null } };

  try {
    const subscriptionResponse = await subscriptionsController.createSubscription({
      paypalRequestId: parsed.data.requestId,
      prefer: "return=representation",
      body: {
        planId: config.donationPlanId,
        customId: parsed.data.requestId,
        plan: {
          billingCycles: [
            {
              sequence: 1,
              totalCycles: 0,
              pricingScheme: {
                fixedPrice: {
                  currencyCode: "USD",
                  value: centsToPayPalDecimal(parsed.data.amountCents),
                },
              },
            },
          ],
        },
      },
    });

    const paypalSubscriptionId = subscriptionResponse.result?.id;
    if (!paypalSubscriptionId) {
      return NextResponse.json(
        { error: "PayPal did not return a subscription ID." },
        { status: 502 }
      );
    }

    const { error: subscriptionError } = await admin.rpc(
      "record_paypal_donation_subscription",
      {
        p_request_id: parsed.data.requestId,
        p_paypal_subscription_id: paypalSubscriptionId,
        p_paypal_plan_id: config.donationPlanId,
        p_user_id: user?.id ?? null,
        p_amount_cents: parsed.data.amountCents,
        p_currency: "USD",
      }
    );

    if (subscriptionError) {
      return NextResponse.json(
        { error: "Unable to securely record this monthly donation." },
        { status: 500 }
      );
    }

    return NextResponse.json({ paypalSubscriptionId });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "PayPal subscription creation failed." },
      { status: 502 }
    );
  }
}
