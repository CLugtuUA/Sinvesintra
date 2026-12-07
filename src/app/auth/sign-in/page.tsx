"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { OrnamentRule } from "@/components/layout/OrnamentRule";

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/admin";

  const [mode, setMode] = useState<"password" | "magic">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(
    searchParams.get("password-updated") === "1"
      ? "Your password was updated. Sign in with the new password."
      : null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setLoading(true);

    try {
      const supabase = createSupabaseBrowserClient();

      if (mode === "password") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setErrorMessage(error.message);
        } else {
          router.push(nextPath);
          router.refresh();
        }
      } else {
        const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
        const { error } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: { emailRedirectTo: redirectTo },
        });
        if (error) {
          setErrorMessage(error.message);
        } else {
          setStatusMessage(
            "A verification link has been dispatched to your email address."
          );
        }
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Unable to authenticate at this time."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword() {
    setErrorMessage(null);
    setStatusMessage(null);

    const emailInput = document.getElementById("signin-email") as HTMLInputElement | null;
    if (!emailInput?.reportValidity()) return;

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent("/auth/reset-password")}`;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo,
      });

      if (error) {
        setErrorMessage(error.message);
      } else {
        setStatusMessage(
          "If an account exists for that address, a password reset link will arrive shortly."
        );
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Unable to request a password reset right now."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-14 sm:px-8">
      <div className="archival-frame p-8 sm:p-10">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ornament">
          Pressroom Authentication
        </p>
        <h1 className="mt-2 font-display text-3xl font-medium text-ink sm:text-4xl">
          Administrative Sign In
        </h1>
        <p className="mt-3 font-serif text-sm leading-relaxed text-ink-secondary">
          Sign in with the authorized administrator account to access the pressroom
          dashboard.
        </p>

        <OrnamentRule className="my-6" />

        {/* Mode Toggle */}
        <div className="mb-6 grid grid-cols-2 border border-rule">
          <button
            type="button"
            onClick={() => setMode("password")}
            className={`py-2 font-mono text-[11px] uppercase tracking-wider transition-colors ${
              mode === "password"
                ? "bg-accent text-accent-contrast"
                : "bg-ground text-ink-secondary hover:bg-surface"
            }`}
          >
            Password
          </button>
          <button
            type="button"
            onClick={() => setMode("magic")}
            className={`border-l border-rule py-2 font-mono text-[11px] uppercase tracking-wider transition-colors ${
              mode === "magic"
                ? "bg-accent text-accent-contrast"
                : "bg-ground text-ink-secondary hover:bg-surface"
            }`}
          >
            Magic Link
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="signin-email"
              className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted"
            >
              Email Address
            </label>
            <input
              id="signin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full border border-rule bg-ground px-3 py-2.5 font-serif text-base text-ink focus:border-accent focus:outline-none"
            />
          </div>

          {mode === "password" && (
            <div>
              <label
                htmlFor="signin-password"
                className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted"
              >
                Password
              </label>
              <input
                id="signin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full border border-rule bg-ground px-3 py-2.5 font-serif text-base text-ink focus:border-accent focus:outline-none"
              />
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="border border-accent bg-surface px-3.5 py-2.5 font-serif text-sm text-accent"
            >
              {errorMessage}
            </div>
          )}

          {statusMessage && (
            <div
              role="status"
              className="border border-ornament bg-surface px-3.5 py-2.5 font-serif text-sm text-ink"
            >
              {statusMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full border border-accent bg-accent px-5 py-3 font-mono text-[11px] uppercase tracking-[0.18em] text-accent-contrast transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {loading
              ? "Authenticating..."
              : mode === "password"
                ? "Sign In"
                : "Send Verification Link"}
          </button>
          <button
            type="button"
            onClick={handleForgotPassword}
            disabled={loading}
            className="w-full py-2 font-mono text-[10px] uppercase tracking-wider text-ink-secondary underline-offset-4 transition-colors hover:text-ink hover:underline disabled:opacity-60"
          >
            Forgot password?
          </button>
        </form>
      </div>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-lg px-4 py-14 font-mono text-xs uppercase tracking-widest text-ink-muted sm:px-8">
          Preparing authentication chamber...
        </div>
      }
    >
      <SignInForm />
    </Suspense>
  );
}
