"use client";

import React from "react";
import Link from "next/link";
import { useViewerSession } from "@/components/auth/ViewerSessionProvider";
import { OrnamentRule } from "@/components/layout/OrnamentRule";

interface EmptyArchiveNoticeProps {
  code: string;
  title: string;
  description: string;
  adminHref?: string;
  adminLabel?: string;
}

export function EmptyArchiveNotice({
  code,
  title,
  description,
  adminHref = "/admin",
  adminLabel = "Open Administrative Dashboard",
}: EmptyArchiveNoticeProps) {
  const { isAdmin } = useViewerSession();

  return (
    <section className="archival-frame p-8 sm:p-12">
      <div className="mx-auto max-w-2xl text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ornament">
          {code}
        </p>
        <h2 className="mt-3 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">
          {title}
        </h2>
        <OrnamentRule className="mx-auto my-6 max-w-xs" />
        <p className="font-serif text-base leading-relaxed text-ink-secondary">
          {description}
        </p>
        {isAdmin && (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href={adminHref}
              className="border border-rule bg-surface px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-ink transition-colors hover:border-accent hover:text-accent"
            >
              {adminLabel}
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
