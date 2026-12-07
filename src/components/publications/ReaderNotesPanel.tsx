"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import {
  createReaderNoteAction,
  deleteReaderNoteAction,
} from "@/app/reader/actions";

interface ReaderNotesPanelProps {
  publicationId: string;
  slug: string;
  isSignedIn: boolean;
  initialNotes: Array<{
    id: string;
    anchor_ref: string;
    body: string;
    created_at: string;
  }>;
}

export function ReaderNotesPanel({
  publicationId,
  slug,
  isSignedIn,
  initialNotes,
}: ReaderNotesPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [anchorRef, setAnchorRef] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!isSignedIn) {
    return (
      <section className="border border-rule bg-surface p-6">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ornament">
          Private Marginalia
        </p>
        <p className="mt-2 font-serif text-sm text-ink-secondary">
          <Link
            href={`/auth/sign-in?next=${encodeURIComponent(`/publications/${slug}`)}`}
            className="text-accent underline-offset-4 hover:underline"
          >
            Sign in
          </Link>{" "}
          to record private reading notes linked to your Reader Account.
        </p>
      </section>
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await createReaderNoteAction(publicationId, slug, anchorRef, body);
      if (!res.ok) {
        setError(res.error ?? "Failed to save note.");
        return;
      }
      setAnchorRef("");
      setBody("");
      router.refresh();
    });
  }

  function handleDelete(noteId: string) {
    startTransition(async () => {
      await deleteReaderNoteAction(noteId, slug);
      router.refresh();
    });
  }

  return (
    <section className="archival-frame p-6">
      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ornament">
        Private Marginalia
      </p>
      <h3 className="mt-1 font-display text-2xl font-medium text-ink">
        Reader Notes
      </h3>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        <input
          type="text"
          placeholder="Section / Folio reference (optional)"
          value={anchorRef}
          onChange={(e) => setAnchorRef(e.target.value)}
          className="w-full border border-rule bg-ground px-3 py-1.5 font-mono text-xs text-ink"
        />
        <textarea
          rows={3}
          required
          placeholder="Record a private annotation..."
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="w-full border border-rule bg-ground px-3 py-2 font-serif text-sm text-ink"
        />
        {error && <p className="font-serif text-xs text-accent">{error}</p>}
        <button
          type="submit"
          disabled={isPending}
          className="border border-accent bg-accent px-4 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-accent-contrast disabled:opacity-60"
        >
          {isPending ? "Saving..." : "Record Note"}
        </button>
      </form>

      {initialNotes.length > 0 && (
        <ul className="mt-6 space-y-3 border-t border-rule-subtle pt-4">
          {initialNotes.map((note) => (
            <li
              key={note.id}
              className="flex items-start justify-between gap-3 border border-rule-subtle bg-ground p-3.5"
            >
              <div>
                {note.anchor_ref && (
                  <p className="font-mono text-[10px] uppercase tracking-wider text-ornament">
                    {note.anchor_ref}
                  </p>
                )}
                <p className="mt-1 font-serif text-sm leading-relaxed text-ink">
                  {note.body}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(note.id)}
                disabled={isPending}
                aria-label="Delete note"
                className="text-ink-muted hover:text-accent"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
