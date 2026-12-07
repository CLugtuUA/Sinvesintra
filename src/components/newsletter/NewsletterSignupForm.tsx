"use client";

import React, { useState } from "react";

export function NewsletterSignupForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);
    setError(null);

    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source: "newsletter_page" }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Unable to subscribe.");
      } else {
        setFeedback(data.message ?? "Subscribed.");
        setEmail("");
      }
    } catch {
      setError("Network error while recording subscription.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="archival-frame p-6 sm:p-8">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ornament">
        Correspondence Registry
      </p>
      <h2 className="mt-2 font-display text-2xl font-medium text-ink sm:text-3xl">
        Receive Archival Dispatches
      </h2>
      <p className="mt-2 max-w-xl font-serif text-sm leading-relaxed text-ink-secondary">
        Enroll your email address to be notified when new essays, monographs, visual
        plates, or digital editions are cataloged.
      </p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <input
          type="email"
          required
          placeholder="reader@domain.org"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-label="Email address for archival dispatches"
          className="flex-1 border border-rule bg-ground px-3.5 py-2.5 font-serif text-base text-ink focus:border-accent focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="border border-accent bg-accent px-6 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-accent-contrast transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {loading ? "Enrolling..." : "Subscribe"}
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className="mt-4 border border-ornament bg-surface px-4 py-2.5 font-serif text-sm text-ink"
        >
          {feedback}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-4 border border-accent bg-surface px-4 py-2.5 font-serif text-sm text-accent"
        >
          {error}
        </div>
      )}
    </form>
  );
}
