import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EmptyArchiveNotice } from "@/components/layout/EmptyArchiveNotice";
import { OrnamentRule } from "@/components/layout/OrnamentRule";
import { ReaderFeedbackSection } from "@/components/feedback/ReaderFeedbackSection";
import { PublicationEntryRow } from "@/components/publications/PublicationEntryRow";
import { getPublishedPublications } from "@/lib/editorial/queries";
import {
  getCachedCategories,
  getCachedApprovedFeedback,
  getCachedHomepageCounts,
  getCachedSiteConfig,
} from "@/lib/editorial/site-config";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [siteConfig, counts, categories, recentPublications, approvedFeedback] = await Promise.all([
    getCachedSiteConfig(),
    getCachedHomepageCounts(),
    getCachedCategories(),
    getPublishedPublications({ limit: 5 }),
    getCachedApprovedFeedback(),
  ]);

  const { copy } = siteConfig;
  const isEmpty =
    counts.publications === 0 && counts.collections === 0 && counts.visualWorks === 0;

  const platformDivisions = [
    {
      numeral: "I",
      title: copy.div_archive_title,
      href: "/archive",
      summary: copy.div_archive_summary,
    },
    {
      numeral: "II",
      title: copy.div_collections_title,
      href: "/collections",
      summary: copy.div_collections_summary,
    },
    {
      numeral: "III",
      title: copy.div_visual_title,
      href: "/visual-archive",
      summary: copy.div_visual_summary,
    },
    {
      numeral: "IV",
      title: copy.div_experience_title,
      href: "/experience",
      summary: copy.div_experience_summary,
    },
    {
      numeral: "V",
      title: copy.div_bookstore_title,
      href: "/bookstore",
      summary: copy.div_bookstore_summary,
    },
    {
      numeral: "VI",
      title: copy.div_newsletter_title,
      href: "/newsletter",
      summary: copy.div_newsletter_summary,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16">
      {/* Opening Folio Header */}
      <section className="grid grid-cols-1 gap-10 border-b border-rule pb-14 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ornament">
            {copy.prospectus_kicker}
          </p>
          <h1 className="mt-4 font-display text-4xl font-medium leading-[1.08] tracking-tight text-ink sm:text-6xl">
            {copy.prospectus_heading}
          </h1>
          <p className="mt-6 max-w-2xl font-serif text-lg leading-relaxed text-ink-secondary">
            {copy.prospectus_summary}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/archive"
              className="inline-flex items-center gap-2 border border-accent bg-accent px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-accent-contrast transition-opacity hover:opacity-90"
            >
              <span>{copy.primary_cta_label}</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
            </Link>
            <Link
              href="/experience"
              className="inline-flex items-center gap-2 border border-rule bg-elevated px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-ink transition-colors hover:border-accent"
            >
              <span>{copy.secondary_cta_label}</span>
            </Link>
          </div>
        </div>

        {/* Archival Ledger Box */}
        <aside className="archival-frame flex flex-col justify-between p-6 lg:col-span-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ornament">
              {copy.registry_title}
            </p>
            <dl className="mt-5 space-y-4 border-t border-rule-subtle pt-4 font-mono text-xs">
              <div className="flex items-baseline justify-between border-b border-rule-subtle pb-3">
                <dt className="text-ink-muted">Published Works</dt>
                <dd className="text-ink">{counts.publications}</dd>
              </div>
              <div className="flex items-baseline justify-between border-b border-rule-subtle pb-3">
                <dt className="text-ink-muted">Collections</dt>
                <dd className="text-ink">{counts.collections}</dd>
              </div>
              <div className="flex items-baseline justify-between border-b border-rule-subtle pb-3">
                <dt className="text-ink-muted">Visual Plates</dt>
                <dd className="text-ink">{counts.visualWorks}</dd>
              </div>
              <div className="flex items-baseline justify-between">
                <dt className="text-ink-muted">Catalog State</dt>
                <dd className="text-accent">
                  {isEmpty ? "Awaiting Authoring" : "Active Catalog"}
                </dd>
              </div>
            </dl>
          </div>

          <p className="mt-6 font-serif text-xs leading-relaxed text-ink-muted">
            {copy.registry_note}
          </p>
        </aside>
      </section>

      {/* Database-Driven Categories Index (when categories exist) */}
      {categories.length > 0 && (
        <section className="border-b border-rule py-8" aria-label="Categories">
          <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.2em] text-ornament">
            Disciplines &amp; Categories
          </p>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className="border border-rule bg-elevated px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-wider text-ink transition-colors hover:border-accent hover:text-accent"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Empty Archive State Notice or Recent Publications */}
      {isEmpty ? (
        <section className="py-14">
          <EmptyArchiveNotice
            code={copy.empty_archive_code}
            title={copy.empty_archive_title}
            description={copy.empty_archive_description}
          />
        </section>
      ) : recentPublications.length > 0 ? (
        <section className="py-14" aria-labelledby="recent-works-heading">
          <div className="mb-6 flex items-baseline justify-between">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ornament">
                Recent Catalog
              </p>
              <h2
                id="recent-works-heading"
                className="mt-1 font-display text-3xl font-medium text-ink"
              >
                Published Works
              </h2>
            </div>
            <Link
              href="/archive"
              className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent hover:underline"
            >
              View Complete Archive
            </Link>
          </div>
          <div className="border-t border-rule">
            {recentPublications.map((pub, idx) => (
              <PublicationEntryRow key={pub.id} publication={pub} index={idx} />
            ))}
          </div>
        </section>
      ) : null}

      <ReaderFeedbackSection entries={approvedFeedback} />

      <OrnamentRule className="my-4" />

      {/* Modular Architecture Directory */}
      <section className="pt-12" aria-labelledby="divisions-heading">
        <div className="mb-8 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ornament">
              {copy.divisions_kicker}
            </p>
            <h2
              id="divisions-heading"
              className="mt-1 font-display text-3xl font-medium text-ink"
            >
              {copy.divisions_heading}
            </h2>
          </div>
          <p className="font-serif text-sm text-ink-muted">
            {copy.divisions_subtext}
          </p>
        </div>

        <div className="grid grid-cols-1 border-t border-l border-rule md:grid-cols-2 lg:grid-cols-3">
          {platformDivisions.map((division) => (
            <Link
              key={division.href}
              href={division.href}
              className="group flex flex-col justify-between border-r border-b border-rule bg-ground p-7 transition-colors hover:bg-surface"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs tracking-[0.2em] text-ornament">
                    {division.numeral}
                  </span>
                  <ArrowRight
                    className="h-4 w-4 text-ink-muted transition-transform group-hover:translate-x-1 group-hover:text-accent"
                    strokeWidth={1.5}
                  />
                </div>
                <h3 className="mt-4 font-display text-2xl font-medium text-ink group-hover:text-accent">
                  {division.title}
                </h3>
                <p className="mt-3 font-serif text-sm leading-relaxed text-ink-secondary">
                  {division.summary}
                </p>
              </div>
              <span className="mt-6 font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted group-hover:text-ink">
                Open Division
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
