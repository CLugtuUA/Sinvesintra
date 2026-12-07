import React from "react";
import { EmptyArchiveNotice } from "@/components/layout/EmptyArchiveNotice";

interface SectionShellProps {
  code: string;
  title: string;
  subtitle: string;
  noticeTitle: string;
  noticeDescription: string;
}

export function SectionShell({
  code,
  title,
  subtitle,
  noticeTitle,
  noticeDescription,
}: SectionShellProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16">
      <header className="mb-12 border-b border-rule pb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ornament">
          {code}
        </p>
        <h1 className="mt-3 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
          {title}
        </h1>
        <p className="mt-4 max-w-2xl font-serif text-base leading-relaxed text-ink-secondary">
          {subtitle}
        </p>
      </header>

      <EmptyArchiveNotice
        code={`${code} · Empty`}
        title={noticeTitle}
        description={noticeDescription}
      />
    </div>
  );
}

