"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { OrnamentRule } from "@/components/layout/OrnamentRule";

function SignUpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/account";

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setLoading(true);

    try {
      const supabase = createSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: redirectTo,
          data: {
            display_name: displayName.trim(),
          },
        },
      });

      if (error) {
        setErrorMessage(error.message);
      } else if (data.session) {
        router.push(nextPath);
        router.refresh();
      } else {
        setStatusMessage(
          "Registration submitted. Please check your inbox to confirm your email address."
        );
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Unable to register at this time."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-14 sm:px-8">
      <div className="archival-frame p-8 sm:p-10">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ornament">
          Reader Registration
        </p>
        <h1 className="mt-2 font-display text-3xl font-medium text-ink sm:text-4xl">
          Create Reader Account
        </h1>
        <p className="mt-3 font-serif text-sm leading-relaxed text-ink-secondary">
          Maintain a personal library of digital editions, synchronized Atelier preferences,
          bookmarks, and margin annotations.
        </p>

        <OrnamentRule className="my-6" />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="signup-name"
              className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted"
            >
              Display Name
            </label>
            <input
              id="signup-name"
              type="text"
              required
              autoComplete="name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1.5 w-full border border-rule bg-ground px-3 py-2.5 font-serif text-base text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="signup-email"
              className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted"
            >
              Email Address
            </label>
            <input
              id="signup-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full border border-rule bg-ground px-3 py-2.5 font-serif text-base text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="signup-password"
              className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted"
            >
              Password (minimum 8 characters)
            </label>
            <input
              id="signup-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full border border-rule bg-ground px-3 py-2.5 font-serif text-base text-ink focus:border-accent focus:outline-none"
            />
          </div>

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
            {loading ? "Registering..." : "Create Account"}
          </button>
        </form>

        <div className="mt-6 border-t border-rule-subtle pt-5 text-center font-serif text-sm text-ink-secondary">
          Already registered?{" "}
          <Link
            href={`/auth/sign-in?next=${encodeURIComponent(nextPath)}`}
            className="text-accent underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function SignUpPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-lg px-4 py-14 font-mono text-xs uppercase tracking-widest text-ink-muted sm:px-8">
          Preparing registration form...
        </div>
      }
    >
      <SignUpForm />
    </Suspense>
  );
}
