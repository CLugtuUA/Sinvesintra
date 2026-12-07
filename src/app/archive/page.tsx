import React from "react";
import Link from "next/link";
import { EmptyArchiveNotice } from "@/components/layout/EmptyArchiveNotice";
import { PublicationEntryRow } from "@/components/publications/PublicationEntryRow";
import {
  getArchiveFilterOptions,
  getPublishedPublications,
} from "@/lib/editorial/queries";
import { getCachedSiteConfig } from "@/lib/editorial/site-config";

export const dynamic = "force-dynamic";

export default async function ArchivePage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    category?: string;
    type?: string;
    collection?: string;
  }>;
}) {
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const categorySlug = params.category?.trim() ?? "";
  const typeSlug = params.type?.trim() ?? "";
  const collectionSlug = params.collection?.trim() ?? "";

  const [siteConfig, filterOptions, publications] = await Promise.all([
    getCachedSiteConfig(),
    getArchiveFilterOptions(),
    getPublishedPublications({
      q: q || undefined,
      categorySlug: categorySlug || undefined,
      typeSlug: typeSlug || undefined,
      collectionSlug: collectionSlug || undefined,
    }),
  ]);

  const { copy } = siteConfig;
  const hasActiveFilter = Boolean(q || categorySlug || typeSlug || collectionSlug);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16">
      <header className="mb-10 border-b border-rule pb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ornament">
          Division I · {copy.div_archive_title}
        </p>
        <h1 className="mt-3 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
          {copy.div_archive_title}
        </h1>
        <p className="mt-4 max-w-2xl font-serif text-base leading-relaxed text-ink-secondary">
          {copy.div_archive_summary}
        </p>
      </header>

      {/* Quick Category Directory when database categories exist */}
      {filterOptions.categories.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <span className="mr-1 font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
            Categories:
          </span>
          <Link
            href="/archive"
            className={`border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider ${
              !categorySlug
                ? "border-accent bg-accent text-accent-contrast"
                : "border-rule bg-ground text-ink-secondary hover:border-accent"
            }`}
          >
            All
          </Link>
          {filterOptions.categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/archive?category=${encodeURIComponent(cat.slug)}`}
              className={`border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider ${
                categorySlug === cat.slug
                  ? "border-accent bg-accent text-accent-contrast"
                  : "border-rule bg-ground text-ink-secondary hover:border-accent"
              }`}
            >
              {cat.name}
            </Link>
          ))}
        </div>
      )}

      {/* Search & Taxonomy Filter Ledger */}
      <form
        method="get"
        action="/archive"
        className="mb-10 grid grid-cols-1 gap-3 border border-rule bg-surface p-4 sm:grid-cols-2 lg:grid-cols-12"
      >
        <div className="lg:col-span-4">
          <label
            htmlFor="archive-q"
            className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted"
          >
            Search Manuscripts
          </label>
          <input
            id="archive-q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Title, abstract, or keywords..."
            className="mt-1 w-full border border-rule bg-ground px-3 py-2 font-serif text-sm text-ink focus:border-accent focus:outline-none"
          />
        </div>

        <div className="lg:col-span-2">
          <label
            htmlFor="archive-type"
            className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted"
          >
            Type
          </label>
          <select
            id="archive-type"
            name="type"
            defaultValue={typeSlug}
            className="mt-1 w-full border border-rule bg-ground px-2.5 py-2 font-mono text-xs text-ink focus:border-accent focus:outline-none"
          >
            <option value="">All Types</option>
            {filterOptions.types.map((t) => (
              <option key={t.id} value={t.slug}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <label
            htmlFor="archive-category"
            className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted"
          >
            Category
          </label>
          <select
            id="archive-category"
            name="category"
            defaultValue={categorySlug}
            className="mt-1 w-full border border-rule bg-ground px-2.5 py-2 font-mono text-xs text-ink focus:border-accent focus:outline-none"
          >
            <option value="">All Categories</option>
            {filterOptions.categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <label
            htmlFor="archive-collection"
            className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted"
          >
            Collection
          </label>
          <select
            id="archive-collection"
            name="collection"
            defaultValue={collectionSlug}
            className="mt-1 w-full border border-rule bg-ground px-2.5 py-2 font-mono text-xs text-ink focus:border-accent focus:outline-none"
          >
            <option value="">All Collections</option>
            {filterOptions.collections.map((col) => (
              <option key={col.id} value={col.slug}>
                {col.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-end gap-2 lg:col-span-2">
          <button
            type="submit"
            className="flex-1 border border-accent bg-accent px-3 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-accent-contrast hover:opacity-90"
          >
            Filter
          </button>
          {hasActiveFilter && (
            <Link
              href="/archive"
              className="border border-rule bg-ground px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-ink-secondary hover:border-accent"
            >
              Reset
            </Link>
          )}
        </div>
      </form>

      {publications.length === 0 ? (
        hasActiveFilter ? (
          <div className="archival-frame p-8 text-center">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ornament">
              No Matching Records
            </p>
            <p className="mt-3 font-serif text-base text-ink-secondary">
              No published works matched your current query or taxonomy filters.
            </p>
            <Link
              href="/archive"
              className="mt-6 inline-block border border-rule bg-surface px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-ink hover:border-accent"
            >
              Clear Filters
            </Link>
          </div>
        ) : (
          <EmptyArchiveNotice
            code="Division I · Empty"
            title="No publications cataloged."
            description="The writing archive is intentionally empty. Publications authored and published in the Administrative Dashboard will appear here with dynamic filtering and full-text search."
            adminHref="/admin/publications"
            adminLabel="Open Publications Studio"
          />
        )
      ) : (
        <div className="border-t border-rule">
          {publications.map((pub, index) => (
            <PublicationEntryRow key={pub.id} publication={pub} index={index} />
          ))}
        </div>
      )}
    </div>
  );
}
