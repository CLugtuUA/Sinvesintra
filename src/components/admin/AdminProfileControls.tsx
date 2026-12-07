"use client";

import React, { useState } from "react";
import { updateAdminProfileAction } from "@/app/admin/access/actions";

export function AdminProfileControls({
  email,
  initialDisplayName,
}: {
  email: string;
  initialDisplayName: string;
}) {
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [savedDisplayName, setSavedDisplayName] = useState(initialDisplayName.trim());
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setError(null);
    setIsSaving(true);

    try {
      const result = await updateAdminProfileAction({ displayName });
      if (result.ok) {
        setDisplayName(result.data.displayName);
        setSavedDisplayName(result.data.displayName);
        setMessage(result.message ?? "Profile updated.");
      } else {
        setError(result.error);
      }
    } catch {
      setError("Unable to update your profile. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="mt-5 border-t border-rule-subtle pt-4" aria-label="Administrator profile">
      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
        Signed in as
      </p>
      <p className="mt-1 break-all font-serif text-xs text-ink-secondary">{email}</p>

      <form onSubmit={handleSubmit} className="mt-3 space-y-2">
        <label
          htmlFor="admin-display-name"
          className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted"
        >
          Display Name
        </label>
        <input
          id="admin-display-name"
          type="text"
          autoComplete="name"
          maxLength={80}
          required
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
          className="w-full border border-rule bg-ground px-2.5 py-2 font-serif text-sm text-ink focus:border-accent focus:outline-none"
        />
        <button
          type="submit"
          disabled={isSaving || displayName.trim() === savedDisplayName}
          className="w-full border border-rule px-2.5 py-2 font-mono text-[10px] uppercase tracking-wider text-ink-secondary transition-colors hover:border-accent hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSaving ? "Saving…" : "Save Profile"}
        </button>
      </form>

      {error && <p role="alert" className="mt-2 font-serif text-xs text-accent">{error}</p>}
      {message && <p role="status" className="mt-2 font-serif text-xs text-ink-secondary">{message}</p>}

      <form action="/auth/sign-out" method="post" className="mt-3">
        <button
          type="submit"
          className="w-full border border-rule-subtle px-2.5 py-2 font-mono text-[10px] uppercase tracking-wider text-ink-muted transition-colors hover:border-accent hover:text-ink"
        >
          Sign Out
        </button>
      </form>
    </section>
  );
}
