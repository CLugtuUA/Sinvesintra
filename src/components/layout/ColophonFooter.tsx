"use client";

import React from "react";
import Link from "next/link";
import { useViewerSession } from "@/components/auth/ViewerSessionProvider";
import { OrnamentRule } from "@/components/layout/OrnamentRule";
import type { SiteCopyConfig } from "@/lib/editorial/site-config";

export function ColophonFooter({
  copy,
  showSupportLink,
}: {
  copy: SiteCopyConfig;
  showSupportLink: boolean;
}) {
  const { isAdmin } = useViewerSession();

  return (
    <footer className="mt-20 border-t border-rule bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8">
        <OrnamentRule className="mb-10" />

        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ornament">
              {copy.colophon_kicker}
            </p>
            <h2 className="mt-2 font-display text-2xl font-medium text-ink">
              {copy.colophon_title}
            </h2>
            <p className="mt-3 max-w-md font-serif text-sm leading-relaxed text-ink-secondary">
              {copy.colophon_description}
            </p>
          </div>

          <div className="md:col-span-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
              Index
            </p>
            <ul className="mt-3 grid grid-cols-2 gap-y-2 font-serif text-sm text-ink-secondary">
              <li>
                <Link href="/archive" className="hover:text-accent">
                  {copy.div_archive_title}
                </Link>
              </li>
              <li>
                <Link href="/collections" className="hover:text-accent">
                  {copy.div_collections_title}
                </Link>
              </li>
              <li>
                <Link href="/visual-archive" className="hover:text-accent">
                  {copy.div_visual_title}
                </Link>
              </li>
              <li>
                <Link href="/experience" className="hover:text-accent">
                  {copy.div_experience_title}
                </Link>
              </li>
              <li>
                <Link href="/bookstore" className="hover:text-accent">
                  {copy.div_bookstore_title}
                </Link>
              </li>
              <li>
                <Link href="/newsletter" className="hover:text-accent">
                  {copy.div_newsletter_title}
                </Link>
              </li>
              {showSupportLink && (
                <li>
                  <Link href="/#support" className="hover:text-accent">
                    {copy.footer_support_label}
                  </Link>
                </li>
              )}
            </ul>
          </div>

          {isAdmin && (
            <div className="md:col-span-3">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
                Governance
              </p>
              <ul className="mt-3 space-y-2 font-serif text-sm text-ink-secondary">
                <li>
                  <Link href="/admin" className="text-accent hover:underline">
                    Administrative Pressroom
                  </Link>
                </li>
              </ul>
            </div>
          )}
        </div>

        <div className="mt-10 flex flex-col justify-between gap-3 border-t border-rule-subtle pt-6 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted sm:flex-row">
          <span>{copy.colophon_footnote_left}</span>
          <span>{copy.colophon_footnote_right}</span>
        </div>
      </div>
    </footer>
  );
}
