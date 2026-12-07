"use client";

import React, { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { ReaderFeedbackEntry } from "@/lib/editorial/site-config";

export function ReaderFeedbackSection({
  entries,
  copy,
}: {
  entries: ReaderFeedbackEntry[];
  copy: {
    kicker: string;
    heading: string;
    summary: string;
  };
}) {
  const [displayName, setDisplayName] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedbackMessage(null);
    setErrorMessage(null);

    // Quietly discard likely bot submissions caught by the hidden honeypot.
    if (website.trim()) {
      setFeedbackMessage("Thank you. Your feedback has been submitted for review.");
      setDisplayName("");
      setMessage("");
      setWebsite("");
      return;
    }

    const normalizedName = displayName.trim();
    const normalizedMessage = message.trim();
    if (normalizedName.length < 1 || normalizedName.length > 80) {
      setErrorMessage("Please enter a name of no more than 80 characters.");
      return;
    }
    if (normalizedMessage.length < 10 || normalizedMessage.length > 1200) {
      setErrorMessage("Feedback must be between 10 and 1,200 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase.from("reader_feedback").insert({
        user_id: user?.id ?? null,
        display_name: normalizedName,
        message: normalizedMessage,
      });

      if (error) {
        setErrorMessage("Feedback could not be submitted right now. Please try again later.");
        return;
      }

      setFeedbackMessage("Thank you. Your feedback has been submitted for admin review.");
      setDisplayName("");
      setMessage("");
    } catch {
      setErrorMessage("Feedback could not be submitted right now. Please try again later.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="border-y border-rule py-12 sm:py-16" aria-labelledby="reader-feedback-heading">
      <div className="mx-auto mb-8 max-w-3xl text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ornament">
          {copy.kicker}
        </p>
        <h2
          id="reader-feedback-heading"
          className="mt-2 font-display text-3xl font-medium text-ink sm:text-4xl"
        >
          {copy.heading}
        </h2>
        <p className="mt-3 font-serif text-sm leading-relaxed text-ink-secondary">
          {copy.summary}
        </p>
      </div>

      <div className="mx-auto max-w-5xl space-y-8">
        <div className="grid gap-4 md:grid-cols-2" aria-label="Approved reader feedback">
          {entries.length > 0 ? (
            entries.map((entry) => (
              <figure key={entry.id} className="flex flex-col justify-center border border-rule-subtle bg-surface p-5 text-center sm:p-6">
                <blockquote className="font-serif text-base leading-relaxed text-ink">
                  “{entry.message}”
                </blockquote>
                <figcaption className="mt-4 border-t border-rule-subtle pt-3 font-mono text-[10px] uppercase tracking-[0.16em] text-ornament">
                  {entry.display_name}
                </figcaption>
              </figure>
            ))
          ) : (
            <div className="border border-rule-subtle bg-surface p-5 text-center font-serif text-sm text-ink-secondary md:col-span-2">
              No reader notes have been published yet. You can be the first to contribute.
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mx-auto max-w-2xl space-y-4 border border-rule bg-elevated p-5 sm:p-6">
          <div>
            <label
              htmlFor="feedback-name"
              className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted"
            >
              Display Name
            </label>
            <input
              id="feedback-name"
              type="text"
              autoComplete="name"
              maxLength={80}
              required
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              className="mt-1.5 w-full border border-rule bg-ground px-3 py-2.5 font-serif text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="feedback-message"
              className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted"
            >
              Your Feedback
            </label>
            <textarea
              id="feedback-message"
              rows={5}
              minLength={10}
              maxLength={1200}
              required
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              className="mt-1.5 w-full resize-y border border-rule bg-ground px-3 py-2.5 font-serif text-sm leading-relaxed text-ink focus:border-accent focus:outline-none"
            />
            <p className="mt-1 text-right font-mono text-[10px] text-ink-muted">
              {message.length}/1200
            </p>
          </div>

          <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
            <label htmlFor="feedback-website">Leave this blank</label>
            <input
              id="feedback-website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(event) => setWebsite(event.target.value)}
            />
          </div>

          {errorMessage && (
            <p role="alert" className="border border-accent bg-ground px-3 py-2 font-serif text-xs text-accent">
              {errorMessage}
            </p>
          )}
          {feedbackMessage && (
            <p role="status" className="border border-rule bg-ground px-3 py-2 font-serif text-xs text-ink-secondary">
              {feedbackMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full border border-accent bg-accent px-4 py-3 font-mono text-[10px] uppercase tracking-[0.16em] text-accent-contrast transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {isSubmitting ? "Submitting…" : "Submit for Review"}
          </button>
          <p className="text-center font-serif text-xs leading-relaxed text-ink-muted">
            Your note will appear here only after admin approval. Do not include private
            information.
          </p>
        </form>
      </div>
    </section>
  );
}
