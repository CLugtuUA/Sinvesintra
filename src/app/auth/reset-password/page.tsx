"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { OrnamentRule } from "@/components/layout/OrnamentRule";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (password !== confirmation) {
      setErrorMessage("The passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase.auth.updateUser({ password });
      if (error || !data.user) {
        setErrorMessage(
          error?.message ?? "This reset link is invalid or has expired. Request a new one."
        );
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle();
      router.replace(profile?.role === "admin" ? "/admin" : "/account");
      router.refresh();
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Unable to update the password. Request a new reset link and try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-14 sm:px-8">
      <section className="archival-frame p-8 sm:p-10">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ornament">
          Account Security
        </p>
        <h1 className="mt-2 font-display text-3xl font-medium text-ink sm:text-4xl">
          Reset your password
        </h1>
        <p className="mt-3 font-serif text-sm leading-relaxed text-ink-secondary">
          Choose a new password of at least 12 characters. This reset form works only
          after opening a valid link sent to your email.
        </p>

        <OrnamentRule className="my-6" />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="reset-password"
              className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted"
            >
              New Password
            </label>
            <input
              id="reset-password"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1.5 w-full border border-rule bg-ground px-3 py-2.5 font-serif text-base text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="reset-password-confirmation"
              className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted"
            >
              Confirm New Password
            </label>
            <input
              id="reset-password-confirmation"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              required
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              className="mt-1.5 w-full border border-rule bg-ground px-3 py-2.5 font-serif text-base text-ink focus:border-accent focus:outline-none"
            />
          </div>

          {errorMessage && (
            <p role="alert" className="border border-accent bg-surface px-3.5 py-2.5 font-serif text-sm text-accent">
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full border border-accent bg-accent px-5 py-3 font-mono text-[11px] uppercase tracking-[0.18em] text-accent-contrast transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {loading ? "Updating Password…" : "Set New Password"}
          </button>
        </form>
      </section>
    </div>
  );
}
