"use client";

import React, { useState } from "react";
import { moderateReaderFeedbackAction } from "@/app/admin/actions";

export interface ModeratedFeedbackEntry {
  id: string;
  display_name: string;
  message: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
}

export function ReaderFeedbackManager({
  initialEntries,
  migrationReady,
}: {
  initialEntries: ModeratedFeedbackEntry[];
  migrationReady: boolean;
}) {
  const [entries, setEntries] = useState(initialEntries);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  async function moderate(id: string, status: "approved" | "rejected") {
    setPendingId(id);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const result = await moderateReaderFeedbackAction({ id, status });
      if (!result.ok) {
        setErrorMessage(result.error);
      } else {
        setEntries((current) =>
          current.map((entry) => (entry.id === id ? { ...entry, status } : entry))
        );
        setStatusMessage(result.message ?? "Feedback updated.");
      }
    } catch {
      setErrorMessage("Unable to update this feedback entry. Please try again.");
    } finally {
      setPendingId(null);
    }
  }

  if (!migrationReady) {
    return (
      <p role="alert" className="border border-rule bg-surface p-5 font-serif text-sm text-ink-secondary">
        Apply supabase/migrations/0008_reader_feedback.sql to enable feedback review.
      </p>
    );
  }

  const pendingCount = entries.filter((entry) => entry.status === "pending").length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between border border-rule bg-surface px-4 py-3">
        <p className="font-serif text-sm text-ink-secondary">
          Review submissions before they appear publicly on the homepage.
        </p>
        <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-ornament">
          {pendingCount} pending
        </span>
      </div>

      {errorMessage && (
        <p role="alert" className="border border-accent bg-surface px-4 py-3 font-serif text-sm text-accent">
          {errorMessage}
        </p>
      )}
      {statusMessage && (
        <p role="status" className="border border-rule bg-surface px-4 py-3 font-serif text-sm text-ink">
          {statusMessage}
        </p>
      )}

      {entries.length === 0 ? (
        <div className="archival-frame p-8 text-center font-serif text-sm text-ink-secondary">
          No feedback has been submitted yet.
        </div>
      ) : (
        <ul className="space-y-4">
          {entries.map((entry) => (
            <li key={entry.id} className="archival-frame p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display text-xl font-medium text-ink">{entry.display_name}</p>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                    {new Date(entry.created_at).toISOString().slice(0, 10)} · {entry.status}
                  </p>
                </div>
                <span
                  className={`border px-2 py-1 font-mono text-[9px] uppercase tracking-wider ${
                    entry.status === "approved"
                      ? "border-ornament text-ornament"
                      : entry.status === "rejected"
                        ? "border-rule text-ink-muted"
                        : "border-accent text-accent"
                  }`}
                >
                  {entry.status}
                </span>
              </div>
              <p className="mt-4 whitespace-pre-wrap font-serif text-sm leading-relaxed text-ink-secondary">
                {entry.message}
              </p>
              <div className="mt-5 flex flex-wrap gap-2 border-t border-rule-subtle pt-4">
                {entry.status !== "approved" && (
                  <button
                    type="button"
                    onClick={() => moderate(entry.id, "approved")}
                    disabled={pendingId === entry.id}
                    className="border border-accent bg-accent px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-accent-contrast hover:opacity-90 disabled:opacity-60"
                  >
                    {pendingId === entry.id ? "Saving…" : "Approve for Homepage"}
                  </button>
                )}
                {entry.status !== "rejected" && (
                  <button
                    type="button"
                    onClick={() => moderate(entry.id, "rejected")}
                    disabled={pendingId === entry.id}
                    className="border border-rule px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-ink-secondary hover:border-accent hover:text-ink disabled:opacity-60"
                  >
                    Reject
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
