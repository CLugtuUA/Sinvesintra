"use client";

import React, { useState, useTransition } from "react";
import { Bookmark } from "lucide-react";
import { toggleBookmarkAction } from "@/app/reader/actions";

interface BookmarkButtonProps {
  publicationId: string;
  slug: string;
  initialBookmarked: boolean;
  isSignedIn: boolean;
}

export function BookmarkButton({
  publicationId,
  slug,
  initialBookmarked,
  isSignedIn,
}: BookmarkButtonProps) {
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    if (!isSignedIn) {
      setMessage("Sign in via Reader Account to save bookmarks.");
      return;
    }
    setMessage(null);
    startTransition(async () => {
      const res = await toggleBookmarkAction(publicationId, slug);
      if (!res.ok) {
        setMessage(res.error ?? "Unable to update bookmark.");
        return;
      }
      setBookmarked(Boolean(res.bookmarked));
    });
  }

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={isPending}
        className={`inline-flex items-center gap-1.5 border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] transition-colors ${
          bookmarked
            ? "border-accent bg-accent text-accent-contrast"
            : "border-rule bg-elevated text-ink hover:border-accent"
        }`}
      >
        <Bookmark
          className="h-3 w-3"
          fill={bookmarked ? "currentColor" : "none"}
          strokeWidth={1.5}
        />
        <span>{bookmarked ? "Bookmarked" : "Bookmark"}</span>
      </button>
      {message && <span className="font-serif text-xs text-accent">{message}</span>}
    </div>
  );
}
