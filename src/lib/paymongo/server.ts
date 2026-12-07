import { createHmac, timingSafeEqual } from "node:crypto";

interface PayMongoCheckoutSessionResponse {
  data?: {
    id?: string;
    attributes?: {
      checkout_url?: string;
    };
  };
  errors?: Array<{
    detail?: string;
    code?: string;
  }>;
}

export function getPayMongoConfig() {
  const secretKey = (process.env.PAYMONGO_SECRET_KEY ?? "").trim();
  const webhookSecret = (process.env.PAYMONGO_WEBHOOK_SECRET ?? "").trim();
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000")
    .trim()
    .replace(/\/+$/, "");

  let validSiteUrl = false;
  try {
    const parsedUrl = new URL(siteUrl);
    validSiteUrl = parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:";
  } catch {
    validSiteUrl = false;
  }

  return {
    secretKey,
    webhookSecret,
    siteUrl,
    isCheckoutConfigured: Boolean(secretKey && webhookSecret && validSiteUrl),
    isWebhookConfigured: Boolean(webhookSecret),
  };
}

export async function createPayMongoCheckoutSession(params: {
  amountCents: number;
  itemName: string;
  referenceNumber: string;
  successUrl: string;
  cancelUrl: string;
}) {
  const { secretKey, isCheckoutConfigured } = getPayMongoConfig();
  if (!isCheckoutConfigured) {
    throw new Error("PayMongo checkout is not configured.");
  }

  const response = await fetch("https://api.paymongo.com/v2/checkout_sessions", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${secretKey}:`).toString("base64")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      data: {
        attributes: {
          line_items: [
            {
              name: params.itemName.slice(0, 255),
              amount: params.amountCents,
              currency: "PHP",
              quantity: 1,
            },
          ],
          payment_method_types: ["gcash"],
          success_url: params.successUrl,
          cancel_url: params.cancelUrl,
          reference_number: params.referenceNumber,
        },
      },
    }),
    signal: AbortSignal.timeout(15000),
  });

  const result = (await response.json()) as PayMongoCheckoutSessionResponse;
  const sessionId = result.data?.id;
  const checkoutUrl = result.data?.attributes?.checkout_url;

  if (!response.ok || !sessionId || !checkoutUrl) {
    const detail = result.errors?.[0]?.detail;
    throw new Error(detail ?? "PayMongo could not create a checkout session.");
  }

  return { sessionId, checkoutUrl };
}

function matchesHmac(secret: string, value: string, signature: string): boolean {
  if (!/^[\da-f]{64}$/i.test(signature)) return false;

  const expected = createHmac("sha256", secret).update(value).digest();
  const received = Buffer.from(signature, "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export function verifyPayMongoWebhookSignature(
  headers: Headers,
  rawBody: string
): boolean {
  const { webhookSecret } = getPayMongoConfig();
  const signatureHeader =
    headers.get("x-paymongo-signature") ?? headers.get("paymongo-signature");

  if (!webhookSecret || !signatureHeader) return false;

  const signatures = new Map<string, string>();
  for (const [key, value] of signatureHeader.matchAll(/([\w-]+)=([^,;]+)/g)) {
    signatures.set(key.toLowerCase(), value.trim());
  }

  const timestamp = signatures.get("t");
  const candidates = [
    signatureHeader.trim(),
    signatures.get("te"),
    signatures.get("li"),
  ].filter((value): value is string => Boolean(value));

  return candidates.some(
    (signature) =>
      matchesHmac(webhookSecret, rawBody, signature) ||
      (timestamp !== undefined &&
        matchesHmac(webhookSecret, `${timestamp}.${rawBody}`, signature))
  );
}
