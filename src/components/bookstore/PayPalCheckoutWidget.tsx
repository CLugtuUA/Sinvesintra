"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PayPalButtons, PayPalScriptProvider } from "@paypal/react-paypal-js";
import { Download, Play } from "lucide-react";

interface PayPalCheckoutWidgetProps {
  productId: string;
  slug: string;
  priceCents: number;
  currency: string;
  hasAsset: boolean;
  isVideo: boolean;
  isSignedIn: boolean;
  hasEntitlement: boolean;
  paypalClientId: string;
  gcashConfigured: boolean;
}

export function PayPalCheckoutWidget({
  productId,
  slug,
  priceCents,
  currency,
  hasAsset,
  isVideo,
  isSignedIn,
  hasEntitlement,
  paypalClientId,
  gcashConfigured,
}: PayPalCheckoutWidgetProps) {
  const router = useRouter();
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [gcashLoading, setGcashLoading] = useState(false);

  if (hasEntitlement || priceCents === 0 || downloadUrl) {
    const href = downloadUrl ?? `/api/downloads/${productId}`;
    return (
      <div className="space-y-3 border border-ornament bg-surface p-5">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ornament">
          {isVideo
            ? priceCents === 0
              ? "Open Film"
              : "Film Unlocked"
            : priceCents === 0
              ? "Open Edition"
              : "Edition Unlocked"}
        </p>
        {isVideo ? (
          <Link
            href={`/visual-archive/${slug}`}
            className="inline-flex w-full items-center justify-center gap-2 border border-accent bg-accent px-5 py-3 font-mono text-[11px] uppercase tracking-[0.18em] text-accent-contrast hover:opacity-90"
          >
            <Play className="h-4 w-4" strokeWidth={1.5} />
            <span>Watch Film</span>
          </Link>
        ) : hasAsset ? (
          <a
            href={href}
            className="inline-flex w-full items-center justify-center gap-2 border border-accent bg-accent px-5 py-3 font-mono text-[11px] uppercase tracking-[0.18em] text-accent-contrast hover:opacity-90"
          >
            <Download className="h-4 w-4" strokeWidth={1.5} />
            <span>Download Digital Edition</span>
          </a>
        ) : (
          <p className="font-serif text-sm text-ink-secondary">
            {statusMessage ?? "Access granted for this digital edition."}
          </p>
        )}
      </div>
    );
  }

  if (!paypalClientId && !gcashConfigured) {
    return (
      <div className="border border-rule bg-surface p-5">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent">
          Payment Gateway Pending Configuration
        </p>
        <p className="mt-2 font-serif text-sm text-ink-secondary">
          Configure PayPal or PayMongo on the server to activate online checkout.
        </p>
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="space-y-3 border border-rule bg-surface p-5">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ornament">
          Sign in to purchase
        </p>
        <p className="font-serif text-sm text-ink-secondary">
          Paid editions are linked to your reader account so your purchase and downloads stay
          protected.
        </p>
        <Link
          href={`/auth/sign-in?next=${encodeURIComponent(`/bookstore/${slug}`)}`}
          className="inline-flex border border-accent bg-accent px-5 py-3 font-mono text-[11px] uppercase tracking-[0.18em] text-accent-contrast hover:opacity-90"
        >
          Sign in to continue
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4 border border-rule bg-surface p-5">
      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ornament">
        Choose a payment method
      </p>

      {paypalClientId && (
        <PayPalScriptProvider
          options={{
            clientId: paypalClientId,
            currency,
            intent: "capture",
          }}
        >
          <PayPalButtons
            style={{ layout: "vertical", shape: "rect", label: "checkout" }}
            createOrder={async () => {
              setErrorMessage(null);
              const res = await fetch("/api/paypal/orders", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ productId, requestId }),
              });
              const data = (await res.json()) as { paypalOrderId?: string; error?: string };
              if (!res.ok || !data.paypalOrderId) {
                throw new Error(data.error ?? "Unable to initialize PayPal order.");
              }
              return data.paypalOrderId;
            }}
            onApprove={async (data) => {
              setErrorMessage(null);
              const res = await fetch(
                `/api/paypal/orders/${encodeURIComponent(data.orderID)}/capture`,
                { method: "POST" }
              );
              const captureData = (await res.json()) as {
                status?: string;
                downloadUrl?: string | null;
                error?: string;
              };
              if (!res.ok || captureData.status !== "COMPLETED") {
                setErrorMessage(
                  captureData.error ?? "Unable to verify payment capture."
                );
                return;
              }
              if (captureData.downloadUrl) {
                setDownloadUrl(captureData.downloadUrl);
              }
              setStatusMessage(
                isVideo
                  ? "Payment confirmed. Your film is ready to watch."
                  : "Payment confirmed. Your digital edition is ready."
              );
              router.refresh();
            }}
            onError={(err) => {
              setErrorMessage(
                err instanceof Error ? err.message : "PayPal checkout encountered an error."
              );
            }}
            onCancel={() => {
              setRequestId(crypto.randomUUID());
            }}
          />
        </PayPalScriptProvider>
      )}

      {gcashConfigured && currency === "PHP" && (
        <button
          type="button"
          disabled={gcashLoading}
          onClick={async () => {
            setGcashLoading(true);
            setErrorMessage(null);
            try {
              const response = await fetch("/api/paymongo/orders/sessions", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ productId, requestId }),
              });
              const data = (await response.json()) as {
                checkoutUrl?: string;
                error?: string;
              };
              if (!response.ok || !data.checkoutUrl) {
                throw new Error(data.error ?? "Unable to initialize GCash checkout.");
              }
              window.location.assign(data.checkoutUrl);
            } catch (error) {
              setErrorMessage(
                error instanceof Error ? error.message : "Unable to initialize GCash checkout."
              );
              setGcashLoading(false);
            }
          }}
          className="w-full border border-ornament bg-elevated px-5 py-3 font-mono text-[11px] uppercase tracking-[0.18em] text-ink hover:border-accent disabled:cursor-wait disabled:opacity-60"
        >
          {gcashLoading ? "Connecting to GCash…" : "Pay with GCash"}
        </button>
      )}

      {gcashConfigured && currency !== "PHP" && (
        <p className="font-serif text-xs text-ink-muted">
          GCash checkout is available for PHP-priced editions. PayPal supports this edition’s{" "}
          {currency} price.
        </p>
      )}

      {!paypalClientId && (!gcashConfigured || currency !== "PHP") && (
        <p className="font-serif text-sm text-ink-secondary">
          {gcashConfigured
            ? "GCash checkout is available only for editions priced in PHP."
            : "PayPal is not configured for checkout."}
        </p>
      )}

      {statusMessage && (
        <div className="border border-ornament bg-elevated px-3 py-2 font-serif text-sm text-ink">
          {statusMessage}
        </div>
      )}

      {errorMessage && (
        <div className="border border-accent bg-elevated px-3 py-2 font-serif text-sm text-accent">
          {errorMessage}
        </div>
      )}
    </div>
  );
}
