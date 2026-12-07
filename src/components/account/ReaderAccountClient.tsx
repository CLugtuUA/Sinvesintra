"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useAppearance } from "@/components/appearance/AppearanceProvider";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { resolveThemeId } from "@/lib/theme/tokens";
import type { Profile } from "@/types/database";

interface BookmarkedPublicationItem {
  id: string;
  slug: string;
  title: string;
}

interface ReaderNoteSummary {
  id: string;
  anchor_ref: string;
  body: string;
  publication_slug: string | null;
  publication_title: string | null;
}

interface EntitledEditionItem {
  id: string;
  productId: string;
  title: string;
  slug: string;
  productType: string;
  hasAsset: boolean;
}

interface ReaderAccountClientProps {
  email: string;
  profile: Profile | null;
  schemaReady: boolean;
  bookmarks?: BookmarkedPublicationItem[];
  notes?: ReaderNoteSummary[];
  editions?: EntitledEditionItem[];
}

export function ReaderAccountClient({
  email,
  profile,
  schemaReady,
  bookmarks = [],
  notes = [],
  editions = [],
}: ReaderAccountClientProps) {
  const {
    state,
    setEnvironment,
    setTheme,
    setTokenOverride,
    setReaderMeasure,
    setReaderScale,
  } = useAppearance();

  const [displayName, setDisplayName] = useState(profile?.display_name ?? "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingTheme, setSavingTheme] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setSavingProfile(true);
    setFeedback(null);
    setError(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: updateErr } = await supabase
        .from("profiles")
        .update({ display_name: displayName.trim() })
        .eq("id", profile.id);

      if (updateErr) {
        setError(updateErr.message);
      } else {
        setFeedback("Reader profile updated.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSyncAppearanceToAccount() {
    if (!profile) return;
    setSavingTheme(true);
    setFeedback(null);
    setError(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: updateErr } = await supabase
        .from("profiles")
        .update({ appearance_preferences: state })
        .eq("id", profile.id);

      if (updateErr) {
        setError(updateErr.message);
      } else {
        setFeedback("Current appearance saved to your reader account.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sync appearance.");
    } finally {
      setSavingTheme(false);
    }
  }

  function handleRestoreSavedAppearance() {
    if (!profile?.appearance_preferences) return;
    const saved = profile.appearance_preferences as Partial<typeof state>;
    if (saved.environment === "academic" || saved.environment === "esoteric") {
      setEnvironment(saved.environment);
    }
    if (saved.theme) {
      setTheme(resolveThemeId(saved.theme, state.theme));
    }
    if (saved.overrides && typeof saved.overrides === "object") {
      Object.entries(saved.overrides).forEach(([k, v]) => {
        if (typeof v === "string") {
          setTokenOverride(k as keyof typeof state.overrides, v);
        }
      });
    }
    if (
      saved.readerMeasure === "narrow" ||
      saved.readerMeasure === "standard" ||
      saved.readerMeasure === "wide"
    ) {
      setReaderMeasure(saved.readerMeasure);
    }
    if (
      saved.readerScale === "compact" ||
      saved.readerScale === "standard" ||
      saved.readerScale === "large"
    ) {
      setReaderScale(saved.readerScale);
    }
    setFeedback("Saved appearance preferences applied.");
  }

  return (
    <div className="space-y-10">
      {!schemaReady && (
        <div className="archival-frame border-accent p-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
            Database Migration Pending
          </p>
          <p className="mt-2 font-serif text-sm leading-relaxed text-ink-secondary">
            Supabase connection is active, but the PostgreSQL tables have not been created
            yet. Run the SQL files in{" "}
            <code className="font-mono text-xs text-ink">supabase/migrations/</code> inside
            your Supabase SQL Editor to activate profiles, bookmarks, notes, and library
            entitlements.
          </p>
        </div>
      )}

      {/* Identity & Actions */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <section className="archival-frame p-6 sm:p-8 lg:col-span-7">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ornament">
            Identity Record
          </p>
          <h2 className="mt-2 font-display text-2xl font-medium text-ink">
            Reader Profile
          </h2>

          <form onSubmit={handleSaveProfile} className="mt-6 space-y-4">
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                Email
              </label>
              <p className="mt-1 border border-rule-subtle bg-surface px-3 py-2 font-mono text-xs text-ink-secondary">
                {email}
              </p>
            </div>

            <div>
              <label
                htmlFor="reader-display-name"
                className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted"
              >
                Display Name
              </label>
              <input
                id="reader-display-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                disabled={!schemaReady || !profile}
                className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-serif text-base text-ink focus:border-accent focus:outline-none disabled:opacity-50"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <div className="font-mono text-xs text-ink-muted">
                Role:{" "}
                <span className="uppercase text-ink">{profile?.role ?? "reader"}</span>
              </div>

              <button
                type="submit"
                disabled={savingProfile || !schemaReady || !profile}
                className="border border-accent bg-accent px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-accent-contrast transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {savingProfile ? "Saving..." : "Save Profile"}
              </button>
            </div>
          </form>

          {profile?.role === "admin" && (
            <div className="mt-6 border-t border-rule-subtle pt-4">
              <Link
                href="/admin"
                className="inline-block border border-rule bg-surface px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-ink hover:border-accent hover:text-accent"
              >
                Enter Administrative Pressroom
              </Link>
            </div>
          )}
        </section>

        {/* Appearance Synchronization */}
        <section className="archival-frame flex flex-col justify-between p-6 sm:p-8 lg:col-span-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ornament">
              Appearance Preferences
            </p>
            <h2 className="mt-2 font-display text-2xl font-medium text-ink">
              Saved Theme
            </h2>
            <p className="mt-3 font-serif text-sm leading-relaxed text-ink-secondary">
              Save your selected color theme, custom tokens, and reading preferences to
              this account.
            </p>

            <dl className="mt-5 space-y-2 border-t border-rule-subtle pt-4 font-mono text-xs">
              <div className="flex justify-between">
                <dt className="text-ink-muted">Active Theme</dt>
                <dd className="uppercase text-ink">{state.theme}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-muted">Custom Overrides</dt>
                <dd className="text-ink">{Object.keys(state.overrides).length}</dd>
              </div>
            </dl>
          </div>

          <div className="mt-6 space-y-2.5">
            <button
              type="button"
              onClick={handleSyncAppearanceToAccount}
              disabled={savingTheme || !schemaReady || !profile}
              className="w-full border border-rule bg-surface px-4 py-2.5 font-mono text-[11px] uppercase tracking-wider text-ink transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
            >
              {savingTheme ? "Saving..." : "Save Appearance to Account"}
            </button>

            <button
              type="button"
              onClick={handleRestoreSavedAppearance}
              disabled={!schemaReady || !profile?.appearance_preferences}
              className="w-full border border-rule-subtle bg-ground px-4 py-2.5 font-mono text-[11px] uppercase tracking-wider text-ink-secondary transition-colors hover:border-rule hover:text-ink disabled:opacity-50"
            >
              Restore Saved Appearance
            </button>
          </div>
        </section>
      </div>

      {feedback && (
        <div
          role="status"
          className="border border-ornament bg-surface px-4 py-3 font-serif text-sm text-ink"
        >
          {feedback}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="border border-accent bg-surface px-4 py-3 font-serif text-sm text-accent"
        >
          {error}
        </div>
      )}

      {/* Library, Bookmarks & Notes placeholders (populated in Stages 4 & 6) */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <section className="border border-rule bg-ground p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ornament">
            Library
          </p>
          <h3 className="mt-2 font-display text-xl font-medium text-ink">
            Library ({editions.length})
          </h3>
          {editions.length === 0 ? (
            <p className="mt-2 font-serif text-sm text-ink-muted">
              No purchased editions or films yet.
            </p>
          ) : (
            <ul className="mt-3 space-y-2.5 border-t border-rule-subtle pt-3">
              {editions.map((ed) => (
                <li
                  key={ed.id}
                  className="flex items-center justify-between gap-3 border-b border-rule-subtle pb-2 last:border-0"
                >
                  <Link
                    href={`/bookstore/${ed.slug}`}
                    className="font-serif text-sm text-ink hover:text-accent"
                  >
                    {ed.title}
                  </Link>
                  {ed.productType === "video" ? (
                    <Link
                      href={`/visual-archive/${ed.slug}`}
                      className="border border-rule px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-accent hover:border-accent"
                    >
                      Watch Film
                    </Link>
                  ) : ed.hasAsset ? (
                    <a
                      href={`/api/downloads/${ed.productId}`}
                      className="border border-rule px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-accent hover:border-accent"
                    >
                      Download
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="border border-rule bg-ground p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ornament">
            Bookmarks
          </p>
          <h3 className="mt-2 font-display text-xl font-medium text-ink">
            Saved Reading ({bookmarks.length})
          </h3>
          {bookmarks.length === 0 ? (
            <p className="mt-2 font-serif text-sm text-ink-muted">
              No bookmarked publications yet.
            </p>
          ) : (
            <ul className="mt-3 space-y-2 border-t border-rule-subtle pt-3">
              {bookmarks.map((b) => (
                <li key={b.id}>
                  <Link
                    href={`/publications/${b.slug}`}
                    className="font-serif text-sm text-ink hover:text-accent"
                  >
                    {b.title}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="border border-rule bg-ground p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ornament">
            Marginalia
          </p>
          <h3 className="mt-2 font-display text-xl font-medium text-ink">
            Private Notes ({notes.length})
          </h3>
          {notes.length === 0 ? (
            <p className="mt-2 font-serif text-sm text-ink-muted">
              No reader annotations recorded yet.
            </p>
          ) : (
            <ul className="mt-3 space-y-2.5 border-t border-rule-subtle pt-3">
              {notes.map((n) => (
                <li key={n.id} className="border-b border-rule-subtle pb-2 last:border-0">
                  {n.publication_slug && (
                    <Link
                      href={`/publications/${n.publication_slug}`}
                      className="font-mono text-[10px] uppercase tracking-wider text-ornament hover:text-accent"
                    >
                      {n.publication_title ?? n.publication_slug}
                    </Link>
                  )}
                  <p className="mt-1 line-clamp-2 font-serif text-xs text-ink-secondary">
                    {n.body}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Sign out */}
      <div className="border-t border-rule-subtle pt-6">
        <form action="/auth/sign-out" method="post">
          <button
            type="submit"
            className="border border-rule px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-ink-secondary transition-colors hover:border-accent hover:text-accent"
          >
            Sign Out
          </button>
        </form>
      </div>
    </div>
  );
}
