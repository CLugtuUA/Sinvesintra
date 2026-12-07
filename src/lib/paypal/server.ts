import {
  Client,
  Environment,
  OrdersController,
  type Order,
} from "@paypal/paypal-server-sdk";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export function getPayPalConfig() {
  const clientId = (process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID ?? "").trim();
  const clientSecret = (process.env.PAYPAL_CLIENT_SECRET ?? "").trim();
  const webhookId = (process.env.PAYPAL_WEBHOOK_ID ?? "").trim();
  const envName =
    (process.env.PAYPAL_ENVIRONMENT ?? "sandbox").trim().toLowerCase() === "production"
      ? "production"
      : "sandbox";

  return {
    clientId,
    clientSecret,
    webhookId,
    envName,
    apiBaseUrl:
      envName === "production"
        ? "https://api-m.paypal.com"
        : "https://api-m.sandbox.paypal.com",
    isConfigured: Boolean(clientId && clientSecret),
  };
}

export function createPayPalOrdersController() {
  const cfg = getPayPalConfig();
  if (!cfg.isConfigured) {
    return null;
  }

  const client = new Client({
    clientCredentialsAuthCredentials: {
      oAuthClientId: cfg.clientId,
      oAuthClientSecret: cfg.clientSecret,
    },
    timeout: 15000,
    environment:
      cfg.envName === "production" ? Environment.Production : Environment.Sandbox,
  });

  return new OrdersController(client);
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
  captureId?: string | null;
  payerEmail?: string | null;
  rawPayload?: Order | Record<string, unknown>;
}) {
  const admin = createSupabaseAdminClient();
  if (!admin) {
    throw new Error("Supabase service client unavailable.");
  }

  const { data: orderRow, error: orderErr } = await admin
    .from("orders")
    .select("id, user_id, customer_email, status")
    .eq("paypal_order_id", params.paypalOrderId)
    .maybeSingle();

  if (orderErr || !orderRow) {
    throw new Error("Matching order record not found.");
  }

  const resolvedEmail = params.payerEmail?.trim() || orderRow.customer_email;

  const { error: updateErr } = await admin
    .from("orders")
    .update({
      status: "paid",
      paypal_capture_id: params.captureId ?? null,
      customer_email: resolvedEmail,
      raw_payload: params.rawPayload ?? {},
    })
    .eq("id", orderRow.id);

  if (updateErr) {
    throw new Error(updateErr.message);
  }

  const { data: items, error: itemsErr } = await admin
    .from("order_items")
    .select("product_id")
    .eq("order_id", orderRow.id);

  if (itemsErr) {
    throw new Error(itemsErr.message);
  }

  for (const item of items ?? []) {
    await admin.from("entitlements").upsert(
      {
        order_id: orderRow.id,
        product_id: item.product_id,
        user_id: orderRow.user_id,
        email: resolvedEmail,
      },
      { onConflict: "order_id,product_id" }
    );
  }

  return { orderId: orderRow.id };
}
