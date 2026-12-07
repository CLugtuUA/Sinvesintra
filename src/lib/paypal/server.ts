import {
  Client,
  Environment,
  OrdersController,
  SubscriptionsController,
  type Order,
} from "@paypal/paypal-server-sdk";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export function getPayPalConfig() {
  const clientId = (process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID ?? "").trim();
  const clientSecret = (process.env.PAYPAL_CLIENT_SECRET ?? "").trim();
  const webhookId = (process.env.PAYPAL_WEBHOOK_ID ?? "").trim();
  const donationPlanId = (process.env.PAYPAL_DONATION_PLAN_ID ?? "").trim();
  const envName =
    (process.env.PAYPAL_ENVIRONMENT ?? "sandbox").trim().toLowerCase() === "production"
      ? "production"
      : "sandbox";

  return {
    clientId,
    clientSecret,
    webhookId,
    donationPlanId,
    envName,
    apiBaseUrl:
      envName === "production"
        ? "https://api-m.paypal.com"
        : "https://api-m.sandbox.paypal.com",
    isConfigured: Boolean(clientId && clientSecret),
  };
}

function createPayPalClient() {
  const cfg = getPayPalConfig();
  if (!cfg.isConfigured) {
    return null;
  }

  return new Client({
    clientCredentialsAuthCredentials: {
      oAuthClientId: cfg.clientId,
      oAuthClientSecret: cfg.clientSecret,
    },
    timeout: 15000,
    environment:
      cfg.envName === "production" ? Environment.Production : Environment.Sandbox,
  });
}

export function createPayPalOrdersController() {
  const client = createPayPalClient();
  return client ? new OrdersController(client) : null;
}

export function createPayPalSubscriptionsController() {
  const client = createPayPalClient();
  return client ? new SubscriptionsController(client) : null;
}

/**
 * Verifies a PayPal webhook signature using PayPal's official verification endpoint.
 */
export async function verifyPayPalWebhookSignature(
  headers: Headers,
  rawBody: string
): Promise<boolean> {
  const cfg = getPayPalConfig();
  if (!cfg.isConfigured || !cfg.webhookId) {
    return false;
  }

  const transmissionId = headers.get("paypal-transmission-id");
  const transmissionTime = headers.get("paypal-transmission-time");
  const certUrl = headers.get("paypal-cert-url");
  const authAlgo = headers.get("paypal-auth-algo");
  const transmissionSig = headers.get("paypal-transmission-sig");

  if (
    !transmissionId ||
    !transmissionTime ||
    !certUrl ||
    !authAlgo ||
    !transmissionSig
  ) {
    return false;
  }

  const basicAuth = Buffer.from(`${cfg.clientId}:${cfg.clientSecret}`).toString(
    "base64"
  );
  const tokenRes = await fetch(`${cfg.apiBaseUrl}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicAuth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });

  if (!tokenRes.ok) return false;
  const tokenJson = (await tokenRes.json()) as { access_token?: string };
  if (!tokenJson.access_token) return false;

  let webhookEvent: unknown;
  try {
    webhookEvent = JSON.parse(rawBody);
  } catch {
    return false;
  }

  const verifyRes = await fetch(
    `${cfg.apiBaseUrl}/v1/notifications/verify-webhook-signature`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${tokenJson.access_token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        auth_algo: authAlgo,
        cert_url: certUrl,
        transmission_id: transmissionId,
        transmission_sig: transmissionSig,
        transmission_time: transmissionTime,
        webhook_id: cfg.webhookId,
        webhook_event: webhookEvent,
      }),
    }
  );

  if (!verifyRes.ok) return false;
  const verifyData = (await verifyRes.json()) as { verification_status?: string };
  return verifyData.verification_status === "SUCCESS";
}

/**
 * Shared idempotent order settlement & entitlement grant used by both capture API and webhooks.
 */
export async function settlePayPalOrderAndGrantEntitlements(params: {
  paypalOrderId: string;
  captureId: string;
  payerEmail?: string | null;
  amountTotalCents: number;
  currency: string;
  rawPayload?: Order | Record<string, unknown>;
}) {
  const admin = createSupabaseAdminClient();
  if (!admin) {
    throw new Error("Supabase service client unavailable.");
  }

  const { data: orderId, error } = await admin.rpc("settle_paypal_order", {
    p_paypal_order_id: params.paypalOrderId,
    p_capture_id: params.captureId,
    p_payer_email: params.payerEmail?.trim() || null,
    p_amount_total_cents: params.amountTotalCents,
    p_currency: params.currency,
    p_raw_payload: params.rawPayload ?? {},
  });

  if (error || !orderId) {
    throw new Error(error?.message ?? "PayPal order settlement failed.");
  }

  return { orderId };
}
