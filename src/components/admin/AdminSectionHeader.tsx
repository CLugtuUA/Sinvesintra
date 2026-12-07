import React from "react";

interface AdminSectionHeaderProps {
  code: string;
  title: string;
  description: string;
}

export function AdminSectionHeader({
  code,
  title,
  description,
}: AdminSectionHeaderProps) {
  return (
    <header className="border-b border-rule pb-6">
      <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ornament">
        {code}
      </p>
      <h1 className="mt-2 font-display text-3xl font-medium text-ink sm:text-4xl">
        {title}
      </h1>
      <p className="mt-2 max-w-2xl font-serif text-sm leading-relaxed text-ink-secondary">
        {description}
      </p>
    </header>
  );
}
