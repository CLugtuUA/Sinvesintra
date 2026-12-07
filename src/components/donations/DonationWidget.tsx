"use client";

import React, { useState } from "react";
import { PayPalButtons, PayPalScriptProvider } from "@paypal/react-paypal-js";
import type { SiteCopyConfig } from "@/lib/editorial/site-config";
import { formatPriceCents, paypalDecimalToCents } from "@/lib/utils/currency";

type DonationCopy = Pick<
  SiteCopyConfig,
  | "donation_gateway_pending_heading"
  | "donation_gateway_pending_summary"
  | "donation_amount_label"
  | "donation_amount_placeholder"
  | "donation_amount_help"
  | "donation_amount_caption"
  | "donation_invalid_amount"
  | "donation_one_time_success"
  | "donation_missing_order"
  | "donation_capture_failed"
  | "donation_checkout_error"
  | "donation_disclaimer"
>;

interface DonationWidgetProps {
  paypalClientId: string;
  copy: DonationCopy;
}

export function DonationWidget({
  paypalClientId,
  copy,
}: DonationWidgetProps) {
  const [amount, setAmount] = useState("");
  const [requestId, setRequestId] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const amountCents = paypalDecimalToCents(amount);
  const validAmount =
    amountCents !== null && amountCents >= 100 && amountCents <= 100000;

  if (!paypalClientId) {
    return (
      <div className="border border-rule bg-surface p-5 text-left">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent">
          {copy.donation_gateway_pending_heading}
        </p>
        <p className="mt-2 font-serif text-sm text-ink-secondary">
          {copy.donation_gateway_pending_summary}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-5 border border-rule bg-surface p-5 text-left sm:p-7">
      <div>
        <label className="block">
          <span className="mb-2 block font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
            {copy.donation_amount_label}
          </span>
          <input
            type="number"
            inputMode="decimal"
            min="1"
            max="1000"
            step="0.01"
            value={amount}
            onChange={(event) => {
              setAmount(event.target.value);
              setMessage(null);
              setErrorMessage(null);
            }}
            placeholder={copy.donation_amount_placeholder}
            className="w-full border border-rule bg-ground px-3 py-2 font-mono text-sm text-ink outline-none focus:border-accent"
            aria-describedby="donation-amount-help"
          />
          <span
            id="donation-amount-help"
            className="mt-1 block font-serif text-xs text-ink-muted"
          >
            {copy.donation_amount_help}
          </span>
        </label>
      </div>

      {validAmount ? (
        <div className="space-y-3">
          <p className="font-mono text-xs uppercase tracking-[0.12em] text-ornament">
            {copy.donation_amount_caption}:{" "}
            {formatPriceCents(amountCents, "USD")}
          </p>
          <PayPalScriptProvider
            options={{
              clientId: paypalClientId,
              currency: "USD",
              intent: "capture",
            }}
          >
            <PayPalButtons
              forceReRender={[amountCents, requestId]}
              style={{ layout: "vertical", shape: "rect", label: "pay" }}
              createOrder={async () => {
                setErrorMessage(null);
                const currentRequestId = requestId || crypto.randomUUID();
                setRequestId(currentRequestId);
                const response = await fetch("/api/paypal/donations/orders", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    amountCents,
                    requestId: currentRequestId,
                  }),
                });
                const data = (await response.json()) as {
                  paypalOrderId?: string;
                  error?: string;
                };
                if (!response.ok || !data.paypalOrderId) {
                  throw new Error(data.error ?? copy.donation_checkout_error);
                }
                return data.paypalOrderId;
              }}
              onApprove={async (data) => {
                setErrorMessage(null);
                if (!data.orderID) {
                  setErrorMessage(copy.donation_missing_order);
                  return;
                }

                const response = await fetch(
                  `/api/paypal/donations/orders/${encodeURIComponent(data.orderID)}/capture`,
                  { method: "POST" }
                );
                const captureData = (await response.json()) as {
                  status?: string;
                  error?: string;
                };
                if (!response.ok || captureData.status !== "COMPLETED") {
                  setErrorMessage(captureData.error ?? copy.donation_capture_failed);
                  return;
                }

                setMessage(copy.donation_one_time_success);
                setRequestId("");
              }}
              onCancel={() => setRequestId("")}
              onError={() => {
                setErrorMessage(copy.donation_checkout_error);
              }}
            />
          </PayPalScriptProvider>
        </div>
      ) : (
        amount && (
          <p className="font-serif text-sm text-accent" role="alert">
            {copy.donation_invalid_amount}
          </p>
        )
      )}

      {message && (
        <p className="border border-ornament bg-elevated px-3 py-2 font-serif text-sm text-ink" role="status">
          {message}
        </p>
      )}
      {errorMessage && (
        <p className="border border-accent bg-elevated px-3 py-2 font-serif text-sm text-accent" role="alert">
          {errorMessage}
        </p>
      )}

      <p className="font-serif text-xs leading-relaxed text-ink-muted">
        {copy.donation_disclaimer}
      </p>
    </div>
  );
}
