"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  deleteNewsletterIssueAction,
  updateSubscriberStatusAction,
  upsertNewsletterIssueAction,
} from "@/app/admin/actions";

interface SubscriberRow {
  id: string;
  email: string;
  status: "pending" | "subscribed" | "unsubscribed";
  source: string;
  created_at: string;
}

interface IssueRow {
  id: string;
  subject: string;
  body_markdown: string;
  status: "draft" | "sent";
  sent_at: string | null;
}

export function NewsletterManager({
  initialSubscribers,
  initialIssues,
}: {
  initialSubscribers: SubscriberRow[];
  initialIssues: IssueRow[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [form, setForm] = useState({
    id: undefined as string | undefined,
    subject: "",
    body_markdown: "",
    status: "draft" as "draft" | "sent",
  });
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeEmails = initialSubscribers
    .filter((s) => s.status === "subscribed")
    .map((s) => s.email);

  function exportCsv() {
    const csv = ["email,status,source,created_at"]
      .concat(
        initialSubscribers.map(
          (s) => `${s.email},${s.status},${s.source},${s.created_at}`
        )
      )
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "sinvesintra-subscribers.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setError(null);

    startTransition(async () => {
      const res = await upsertNewsletterIssueAction(form);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setFeedback(res.message ?? "Saved.");
      setForm({ id: undefined, subject: "", body_markdown: "", status: "draft" });
      router.refresh();
    });
  }

  return (
    <div className="space-y-12">
      {/* Issue Composer & Archive */}
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="archival-frame space-y-4 p-6 xl:col-span-6"
        >
          <div className="flex items-center justify-between border-b border-rule-subtle pb-3">
            <h2 className="font-display text-2xl font-medium text-ink">
              {form.id ? "Edit Dispatch" : "Compose Dispatch"}
            </h2>
            {form.id && (
              <button
                type="button"
                onClick={() =>
                  setForm({ id: undefined, subject: "", body_markdown: "", status: "draft" })
                }
                className="font-mono text-[11px] uppercase tracking-wider text-accent hover:underline"
              >
                New Dispatch
              </button>
            )}
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
              Subject
            </label>
            <input
              type="text"
              required
              value={form.subject}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, subject: e.target.value }))
              }
              className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-serif text-sm text-ink"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
              Status
            </label>
            <select
              value={form.status}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  status: e.target.value as "draft" | "sent",
                }))
              }
              className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-mono text-xs text-ink"
            >
              <option value="draft">Draft</option>
              <option value="sent">Published / Sent Archive</option>
            </select>
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
              Body (Markdown)
            </label>
            <textarea
              rows={8}
              value={form.body_markdown}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, body_markdown: e.target.value }))
              }
              className="mt-1.5 w-full border border-rule bg-ground p-3 font-mono text-xs leading-relaxed text-ink"
            />
          </div>

          {error && (
            <div className="border border-accent bg-surface px-3 py-2 font-serif text-sm text-accent">
              {error}
            </div>
          )}
          {feedback && (
            <div className="border border-ornament bg-surface px-3 py-2 font-serif text-sm text-ink">
              {feedback}
            </div>
          )}

          <button
            type="submit"
            disabled={isPending}
            className="w-full border border-accent bg-accent px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-accent-contrast disabled:opacity-60"
          >
            {isPending ? "Saving..." : "Save Dispatch"}
          </button>
        </form>

        <section className="space-y-4 xl:col-span-6">
          <h2 className="font-display text-2xl font-medium text-ink">
            Dispatches ({initialIssues.length})
          </h2>
          {initialIssues.length === 0 ? (
            <div className="border border-rule bg-surface p-6 font-serif text-sm text-ink-muted">
              No dispatches composed yet.
            </div>
          ) : (
            <div className="divide-y divide-rule border border-rule bg-ground">
              {initialIssues.map((issue) => (
                <div
                  key={issue.id}
                  className="flex items-start justify-between gap-4 p-5"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-xl font-medium text-ink">
                        {issue.subject}
                      </h3>
                      <span className="border border-rule-subtle bg-surface px-2 py-0.5 font-mono text-[10px] uppercase text-ornament">
                        {issue.status}
                      </span>
                    </div>
                    {issue.sent_at && (
                      <p className="mt-1 font-mono text-xs text-ink-muted">
                        Sent {new Date(issue.sent_at).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          id: issue.id,
                          subject: issue.subject,
                          body_markdown: issue.body_markdown,
                          status: issue.status,
                        })
                      }
                      className="border border-rule px-3 py-1.5 font-mono text-[10px] uppercase text-ink"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        startTransition(async () => {
                          await deleteNewsletterIssueAction(issue.id);
                          router.refresh();
                        })
                      }
                      className="border border-rule-subtle px-3 py-1.5 font-mono text-[10px] uppercase text-accent"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Subscribers Registry */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-medium text-ink">
            Subscriber Registry ({activeEmails.length} active / {initialSubscribers.length}{" "}
            total)
          </h2>
          {initialSubscribers.length > 0 && (
            <button
              type="button"
              onClick={exportCsv}
              className="border border-rule bg-surface px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-ink hover:border-accent"
            >
              Export CSV
            </button>
          )}
        </div>

        {initialSubscribers.length === 0 ? (
          <div className="border border-rule bg-surface p-6 font-serif text-sm text-ink-muted">
            No newsletter subscribers enrolled yet.
          </div>
        ) : (
          <div className="overflow-x-auto border border-rule bg-ground">
            <table className="w-full text-left font-mono text-xs">
              <thead className="border-b border-rule bg-surface text-[10px] uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Enrolled</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule-subtle">
                {initialSubscribers.map((sub) => (
                  <tr key={sub.id}>
                    <td className="px-4 py-3 text-ink">{sub.email}</td>
                    <td className="px-4 py-3 uppercase text-ornament">{sub.status}</td>
                    <td className="px-4 py-3 text-ink-muted">{sub.source}</td>
                    <td className="px-4 py-3 text-ink-secondary">
                      {new Date(sub.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() =>
                          startTransition(async () => {
                            await updateSubscriberStatusAction(
                              sub.id,
                              sub.status === "subscribed" ? "unsubscribed" : "subscribed"
                            );
                            router.refresh();
                          })
                        }
                        className="border border-rule px-2.5 py-1 text-[10px] uppercase text-ink hover:border-accent"
                      >
                        {sub.status === "subscribed" ? "Unsubscribe" : "Reactivate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
