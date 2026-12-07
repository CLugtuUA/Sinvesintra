"use client";

import React, { useState } from "react";
import { PayPalButtons, PayPalScriptProvider } from "@paypal/react-paypal-js";
import { formatPriceCents, paypalDecimalToCents } from "@/lib/utils/currency";

interface DonationWidgetProps {
  paypalClientId: string;
  recurringEnabled: boolean;
}

export function DonationWidget({
  paypalClientId,
  recurringEnabled,
}: DonationWidgetProps) {
  const [amount, setAmount] = useState("");
  const [frequency, setFrequency] = useState<"one_time" | "monthly">("one_time");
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
          PayPal support is not configured
        </p>
        <p className="mt-2 font-serif text-sm text-ink-secondary">
          Add the PayPal server credentials to the deployment environment to enable
          contributions.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-5 border border-rule bg-surface p-5 text-left sm:p-7">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-2 block font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
            Contribution amount (USD)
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
            placeholder="10.00"
            className="w-full border border-rule bg-ground px-3 py-2 font-mono text-sm text-ink outline-none focus:border-accent"
            aria-describedby="donation-amount-help"
          />
          <span id="donation-amount-help" className="mt-1 block font-serif text-xs text-ink-muted">
            Enter any amount from $1.00 to $1,000.00.
          </span>
        </label>

        <fieldset>
          <legend className="mb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
            Frequency
          </legend>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex items-center gap-2 border border-rule px-3 py-2 font-serif text-sm text-ink">
              <input
                type="radio"
                name="donation-frequency"
                value="one_time"
                checked={frequency === "one_time"}
                onChange={() => {
                  setFrequency("one_time");
                  setRequestId("");
                  setMessage(null);
                  setErrorMessage(null);
                }}
              />
              One-time
            </label>
            <label
              className={`flex items-center gap-2 border border-rule px-3 py-2 font-serif text-sm ${
                recurringEnabled ? "text-ink" : "text-ink-muted"
              }`}
            >
              <input
                type="radio"
                name="donation-frequency"
                value="monthly"
                checked={frequency === "monthly"}
                disabled={!recurringEnabled}
                onChange={() => {
                  setFrequency("monthly");
                  setRequestId("");
                  setMessage(null);
                  setErrorMessage(null);
                }}
              />
              Monthly
            </label>
          </div>
          {!recurringEnabled && (
            <span className="mt-1 block font-serif text-xs text-ink-muted">
              Monthly support needs a PayPal plan and webhook configuration.
            </span>
          )}
        </fieldset>
      </div>

      {frequency === "monthly" && recurringEnabled && (
        <p className="font-serif text-xs leading-relaxed text-ink-muted">
          Monthly payments continue until cancelled. Manage or cancel your subscription
          through your PayPal account.
        </p>
      )}

      {validAmount ? (
        <div className="space-y-3">
          <p className="font-mono text-xs uppercase tracking-[0.12em] text-ornament">
            {frequency === "monthly" ? "Monthly support" : "One-time support"}:{" "}
            {formatPriceCents(amountCents, "USD")}
          </p>
          <PayPalScriptProvider
            key={frequency}
            options={{
              clientId: paypalClientId,
              currency: "USD",
              intent: frequency === "monthly" ? "subscription" : "capture",
              ...(frequency === "monthly" ? { vault: true } : {}),
            }}
          >
            <PayPalButtons
              forceReRender={[frequency, amountCents, requestId]}
              style={{ layout: "vertical", shape: "rect", label: "pay" }}
              createOrder={
                frequency === "one_time"
                  ? async () => {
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
                        throw new Error(data.error ?? "Unable to initialize donation.");
                      }
                      return data.paypalOrderId;
                    }
                  : undefined
              }
              createSubscription={
                frequency === "monthly"
                  ? async () => {
                      setErrorMessage(null);
                      const currentRequestId = requestId || crypto.randomUUID();
                      setRequestId(currentRequestId);
                      const response = await fetch(
                        "/api/paypal/donations/subscriptions",
                        {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            amountCents,
                            requestId: currentRequestId,
                          }),
                        }
                      );
                      const data = (await response.json()) as {
                        paypalSubscriptionId?: string;
                        error?: string;
                      };
                      if (!response.ok || !data.paypalSubscriptionId) {
                        throw new Error(
                          data.error ?? "Unable to initialize monthly support."
                        );
                      }
                      return data.paypalSubscriptionId;
                    }
                  : undefined
              }
              onApprove={async (data) => {
                setErrorMessage(null);
                if (frequency === "monthly") {
                  if (!data.subscriptionID) {
                    setErrorMessage("PayPal did not confirm the subscription.");
                    return;
                  }
                  setMessage(
                    "Thank you. Your monthly support was approved and will be recorded from PayPal’s confirmation."
                  );
                  setRequestId("");
                  return;
                }

                if (!data.orderID) {
                  setErrorMessage("PayPal did not return the donation order.");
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
                  setErrorMessage(captureData.error ?? "Unable to confirm donation.");
                  return;
                }

                setMessage("Thank you for supporting Sinvesintra.");
                setRequestId("");
              }}
              onCancel={() => setRequestId("")}
              onError={() => {
                setErrorMessage("PayPal checkout encountered an error. Please try again.");
              }}
            />
          </PayPalScriptProvider>
        </div>
      ) : (
        amount && (
          <p className="font-serif text-sm text-accent" role="alert">
            Enter a valid amount between $1.00 and $1,000.00.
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
        Contributions support this independent publication and are not represented as
        charitable or tax-deductible gifts.
      </p>
    </div>
  );
}
