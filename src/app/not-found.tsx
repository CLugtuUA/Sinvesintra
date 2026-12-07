import React from "react";
import Link from "next/link";
import { OrnamentRule } from "@/components/layout/OrnamentRule";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-20 sm:px-8">
      <div className="archival-frame p-10 text-center sm:p-14">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ornament">
          Folio 404 · Unindexed Entry
        </p>
        <h1 className="mt-3 font-display text-4xl font-medium text-ink sm:text-5xl">
          Entry Not Found
        </h1>
        <OrnamentRule className="mx-auto my-6 max-w-xs" />
        <p className="font-serif text-base leading-relaxed text-ink-secondary">
          The requested folio, category, collection, or edition does not exist in the
          published catalog.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <Link
            href="/"
            className="border border-accent bg-accent px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-accent-contrast"
          >
            Return Home
          </Link>
          <Link
            href="/archive"
            className="border border-rule bg-surface px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-ink hover:border-accent"
          >
            Open Writing Archive
          </Link>
        </div>
      </div>
    </div>
  );
}
