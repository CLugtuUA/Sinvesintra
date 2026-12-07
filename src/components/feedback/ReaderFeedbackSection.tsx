"use client";

import React, { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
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
  const [activeEntry, setActiveEntry] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function moveEntry(direction: -1 | 1) {
    setActiveEntry((current) => (current + direction + entries.length) % entries.length);
  }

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
      <div className="mb-8 max-w-3xl text-left sm:ml-auto sm:text-right">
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

      <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-12 lg:items-stretch">
        <section className="reader-quote-stage lg:col-span-7" aria-label="Approved reader feedback" aria-roledescription="carousel">
          {entries.length > 0 ? (
            <>
              <figure key={entries[activeEntry]?.id} className="reader-quote-main" aria-live="polite">
                <span className="reader-quote-mark" aria-hidden="true">“</span>
                <blockquote className="font-display text-2xl leading-[1.25] text-ink sm:text-4xl">
                  {entries[activeEntry]?.message}
                </blockquote>
                <figcaption className="mt-7 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.18em] text-ornament">
                  <span className="h-px w-8 bg-ornament" aria-hidden="true" />
                  {entries[activeEntry]?.display_name}
                </figcaption>
              </figure>
              {entries.length > 1 && (
                <div className="reader-quote-controls" aria-label="Reader feedback navigation">
                  <span className="font-mono text-[10px] tracking-wider text-ink-muted" aria-live="polite">
                    {String(activeEntry + 1).padStart(2, "0")} <span className="text-ornament">/</span> {String(entries.length).padStart(2, "0")}
                  </span>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => moveEntry(-1)} aria-label="Previous reader note" className="reader-quote-arrow">
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => moveEntry(1)} aria-label="Next reader note" className="reader-quote-arrow">
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="reader-quote-main flex min-h-64 flex-col justify-center">
              <p className="font-display text-2xl text-ink">The first response is still to come.</p>
              <p className="mt-3 max-w-md font-serif text-sm leading-relaxed text-ink-secondary">
                Share a considered note about the publications or visual work. Approved contributions will be featured here.
              </p>
            </div>
          )}
          <div className="reader-quote-index" aria-hidden="true">FIELD NOTES · 01</div>
        </section>

        <form onSubmit={handleSubmit} className="reader-feedback-form lg:col-span-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ornament">Contribute a response</p>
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
          <p className="font-serif text-xs leading-relaxed text-ink-muted">
            Your note will appear here only after admin approval. Do not include private
            information.
          </p>
        </form>
      </div>
    </section>
  );
}
