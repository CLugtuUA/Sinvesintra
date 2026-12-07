"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PayPalButtons, PayPalScriptProvider } from "@paypal/react-paypal-js";
import { Download, Lock } from "lucide-react";

interface PayPalCheckoutWidgetProps {
  productId: string;
  slug: string;
  priceCents: number;
  currency: string;
  hasAsset: boolean;
  isSignedIn: boolean;
  hasEntitlement: boolean;
  paypalClientId: string;
}

export function PayPalCheckoutWidget({
  productId,
  slug,
  priceCents,
  currency,
  hasAsset,
  isSignedIn,
  hasEntitlement,
  paypalClientId,
}: PayPalCheckoutWidgetProps) {
  const router = useRouter();
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (hasEntitlement || (priceCents === 0 && isSignedIn)) {
    return (
      <div className="space-y-3 border border-ornament bg-surface p-5">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ornament">
          Edition Unlocked
        </p>
        {hasAsset ? (
          <a
            href={`/api/downloads/${productId}`}
            className="inline-flex w-full items-center justify-center gap-2 border border-accent bg-accent px-5 py-3 font-mono text-[11px] uppercase tracking-[0.18em] text-accent-contrast hover:opacity-90"
          >
            <Download className="h-4 w-4" strokeWidth={1.5} />
            <span>Download Digital Edition</span>
          </a>
        ) : (
          <p className="font-serif text-sm text-ink-secondary">
            Entitlement active in your Reader Library.
          </p>
        )}
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="border border-rule bg-surface p-5">
        <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-ornament">
          <Lock className="h-3.5 w-3.5" />
          <span>Reader Account Required</span>
        </div>
        <p className="mt-2 font-serif text-sm text-ink-secondary">
          Sign in before checkout so your digital edition entitlement is bound
          permanently to your Reader Library.
        </p>
        <Link
          href={`/auth/sign-in?next=${encodeURIComponent(`/bookstore/${slug}`)}`}
          className="mt-4 inline-block border border-accent bg-accent px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-accent-contrast"
        >
          Sign In to Acquire
        </Link>
      </div>
    );
  }

  if (!paypalClientId) {
    return (
      <div className="border border-rule bg-surface p-5">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent">
          PayPal Gateway Pending Configuration
        </p>
        <p className="mt-2 font-serif text-sm text-ink-secondary">
          Add <code className="font-mono text-xs">NEXT_PUBLIC_PAYPAL_CLIENT_ID</code>{" "}
          and <code className="font-mono text-xs">PAYPAL_CLIENT_SECRET</code> in your
          environment configuration to activate live PayPal checkout.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 border border-rule bg-surface p-5">
      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ornament">
        Acquire Digital Edition via PayPal
      </p>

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
              body: JSON.stringify({ productId }),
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
            const captureData = (await res.json()) as { status?: string; error?: string };
            if (!res.ok || captureData.status !== "COMPLETED") {
              setErrorMessage(
                captureData.error ?? "Unable to verify payment capture."
              );
              return;
            }
            setStatusMessage("Payment confirmed. Edition unlocked in your Reader Library.");
            router.refresh();
          }}
          onError={(err) => {
            setErrorMessage(
              err instanceof Error ? err.message : "PayPal checkout encountered an error."
            );
          }}
        />
      </PayPalScriptProvider>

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
