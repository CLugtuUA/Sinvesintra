import React from "react";
import Link from "next/link";
import { ArrowRight, Lock } from "lucide-react";
import type { EnrichedPublicationSummary } from "@/lib/editorial/queries";

export function PublicationEntryRow({
  publication,
  index,
  centered = false,
}: {
  publication: EnrichedPublicationSummary;
  index?: number;
  centered?: boolean;
}) {
  const formattedDate = publication.published_at
    ? new Date(publication.published_at).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : null;

  return (
    <article className={`group border-b border-rule py-7 text-center transition-colors ${centered ? "" : "lg:text-left"}`}>
      <div className={`grid grid-cols-1 gap-4 ${centered ? "justify-items-center" : "lg:grid-cols-12"}`}>
        {/* Left Metadata Ledger */}
        <div className={`space-y-2 ${centered ? "" : "lg:col-span-3"}`}>
          <div className="flex flex-wrap items-center justify-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-ornament lg:justify-start">
            {typeof index === "number" && (
              <span>{String(index + 1).padStart(2, "0")}</span>
            )}
            {publication.publication_type && (
              <Link
                href={`/types/${publication.publication_type.slug}`}
                className="border border-rule-subtle bg-surface px-2 py-0.5 hover:border-accent"
              >
                {publication.publication_type.name}
              </Link>
            )}
          </div>

          <div className={`font-mono text-[11px] text-ink-muted ${centered ? "flex flex-wrap justify-center gap-x-3" : ""}`}>
            {formattedDate && <p>{formattedDate}</p>}
            <p>{publication.reading_time_minutes} min read</p>
            {publication.access_level !== "free" && (
              <p className="mt-1 inline-flex items-center gap-1 text-accent">
                <Lock className="h-3 w-3" />
                {publication.access_level === "paid" ? "Edition" : "Account"}
              </p>
            )}
          </div>
        </div>

        {/* Center Title & Abstract */}
        <div className={centered ? "max-w-3xl" : "lg:col-span-7"}>
          <h2 className="font-display text-2xl font-medium tracking-tight text-ink sm:text-3xl">
            <Link
              href={`/publications/${publication.slug}`}
              className="hover:text-accent"
            >
              {publication.title}
            </Link>
          </h2>

          {publication.subtitle && (
            <p className="mt-1.5 font-serif text-base italic text-ink-secondary">
              {publication.subtitle}
            </p>
          )}

          {publication.abstract && (
            <p className="mt-3 font-serif text-sm leading-relaxed text-ink-secondary">
              {publication.abstract}
            </p>
          )}

          {(publication.categories.length > 0 || publication.collections.length > 0) && (
            <div className="mt-4 flex flex-wrap justify-center gap-2 lg:justify-start">
              {publication.categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/categories/${cat.slug}`}
                  className="border border-rule-subtle bg-ground px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-ink-secondary hover:border-accent hover:text-accent"
                >
                  {cat.name}
                </Link>
              ))}
              {publication.collections.map((col) => (
                <Link
                  key={col.id}
                  href={`/collections/${col.slug}`}
                  className="border border-rule-subtle bg-surface px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-ornament hover:border-accent"
                >
                  Vol: {col.title}
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Right Action */}
        <div className={`flex items-start ${centered ? "justify-center" : "lg:col-span-2 lg:justify-end"}`}>
          <Link
            href={`/publications/${publication.slug}`}
            className="inline-flex items-center gap-1.5 border border-rule px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-ink transition-colors hover:border-accent hover:text-accent"
          >
            <span>Read</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </article>
  );
}
