import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpenText, Lock } from "lucide-react";
import { OrnamentRule } from "@/components/layout/OrnamentRule";
import { BookmarkButton } from "@/components/publications/BookmarkButton";
import { ReaderNotesPanel } from "@/components/publications/ReaderNotesPanel";
import { renderScholarlyMarkdown } from "@/lib/editorial/markdown";
import { getPublicationDetailBySlug } from "@/lib/editorial/queries";
import { getAuthSessionContext } from "@/lib/supabase/auth";
import { getPublicStorageUrl } from "@/lib/supabase/storage";

export const dynamic = "force-dynamic";

export default async function PublicationDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [detail, authCtx] = await Promise.all([
    getPublicationDetailBySlug(slug),
    getAuthSessionContext(),
  ]);

  if (!detail) {
    notFound();
  }

  const {
    publication,
    publicationType,
    categories,
    collections,
    hasAccess,
    isBookmarked,
    readerNotes,
  } = detail;

  const layoutTemplate = publicationType?.layout_template ?? "essay";
  const coverUrl = getPublicStorageUrl("public-media", publication.cover_image_path);
  const rendered = hasAccess
    ? renderScholarlyMarkdown(publication.content_markdown)
    : { nodes: [], headings: [] };

  const customFieldEntries = (publicationType?.field_schema ?? [])
    .map((field) => ({
      label: field.label,
      value: publication.custom_fields?.[field.key],
    }))
    .filter((entry) => entry.value !== undefined && entry.value !== null && String(entry.value).trim() !== "");

  const formattedDate = publication.published_at
    ? new Date(publication.published_at).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-8 sm:py-16">
      {/* Breadcrumb */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-rule-subtle pb-4">
        <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
          <Link href="/archive" className="hover:text-accent">
            Archive
          </Link>
          {publicationType && (
            <>
              {" "}
              <span className="text-ornament">/</span>{" "}
              <Link href={`/types/${publicationType.slug}`} className="hover:text-accent">
                {publicationType.name}
              </Link>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {hasAccess && (
            <Link
              href={`/publications/${publication.slug}/read`}
              className="inline-flex items-center gap-1.5 border border-accent bg-accent px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-accent-contrast hover:opacity-90"
            >
              <BookOpenText className="h-3.5 w-3.5" />
              <span>Immersive Reader</span>
            </Link>
          )}
          {Boolean(authCtx.user) && (
            <BookmarkButton
              publicationId={publication.id}
              slug={publication.slug}
              initialBookmarked={isBookmarked}
              isSignedIn={Boolean(authCtx.user)}
            />
          )}
        </div>
      </div>

      {/* Publication Header */}
      <header className="border-b border-rule pb-10">
        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-ornament">
          <span>{publicationType?.name ?? "Manuscript"}</span>
          <span>·</span>
          <span>{publication.reading_time_minutes} min read</span>
          {formattedDate && (
            <>
              <span>·</span>
              <span>{formattedDate}</span>
            </>
          )}
        </div>

        <h1 className="mt-4 font-display text-4xl font-medium leading-[1.08] tracking-tight text-ink sm:text-6xl">
          {publication.title}
        </h1>

        {publication.subtitle && (
          <p className="mt-4 max-w-3xl font-serif text-xl italic leading-relaxed text-ink-secondary">
            {publication.subtitle}
          </p>
        )}

        {publication.abstract && (
          <p className="mt-6 max-w-3xl border-l-2 border-ornament pl-5 font-serif text-base leading-relaxed text-ink-secondary">
            {publication.abstract}
          </p>
        )}

        {/* Categories & Collections */}
        {(categories.length > 0 || collections.length > 0) && (
          <div className="mt-6 flex flex-wrap gap-2">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className="border border-rule bg-ground px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-ink-secondary hover:border-accent hover:text-accent"
              >
                {cat.name}
              </Link>
            ))}
            {collections.map((col) => (
              <Link
                key={col.id}
                href={`/collections/${col.slug}`}
                className="border border-rule bg-surface px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-ornament hover:border-accent"
              >
                Collection: {col.title}
              </Link>
            ))}
          </div>
        )}
      </header>

      {/* Custom Metadata Ledger or Cover Plate (Folio / Monograph) */}
      {(coverUrl || customFieldEntries.length > 0) && (
        <section className="my-10 grid grid-cols-1 gap-8 border-b border-rule-subtle pb-10 lg:grid-cols-12">
          {coverUrl && (
            <div className={customFieldEntries.length > 0 ? "lg:col-span-5" : "lg:col-span-6"}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={coverUrl}
                alt={publication.title}
                className="w-full border border-rule object-cover"
              />
            </div>
          )}
          {customFieldEntries.length > 0 && (
            <div className={coverUrl ? "archival-frame p-6 lg:col-span-7" : "archival-frame p-6 lg:col-span-12"}>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ornament">
                Archival Specifications
              </p>
              <dl className="mt-4 divide-y divide-rule-subtle font-serif text-sm">
                {customFieldEntries.map((entry) => (
                  <div
                    key={entry.label}
                    className="flex flex-col justify-between gap-1 py-2.5 sm:flex-row sm:gap-4"
                  >
                    <dt className="font-mono text-xs uppercase tracking-wider text-ink-muted">
                      {entry.label}
                    </dt>
                    <dd className="text-ink">{String(entry.value)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </section>
      )}

      {/* Body or Gated Access Notice */}
      {!hasAccess ? (
        <section className="my-12 archival-frame p-8 text-center sm:p-12">
          <Lock className="mx-auto h-6 w-6 text-accent" strokeWidth={1.5} />
          <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.2em] text-ornament">
            {publication.access_level === "paid"
              ? "Edition Entitlement Required"
              : "Reader Account Required"}
          </p>
          <h2 className="mt-2 font-display text-3xl font-medium text-ink">
            {publication.access_level === "paid"
              ? "This publication belongs to a digital bookstore edition."
              : "Sign in to read the complete manuscript."}
          </h2>
          <div className="mt-6 flex flex-wrap justify-center gap-4">
            {publication.access_level === "paid" ? (
              <Link
                href="/bookstore"
                className="border border-accent bg-accent px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-accent-contrast"
              >
                Visit Digital Bookstore
              </Link>
            ) : (
              <Link
                href={`/auth/sign-in?next=${encodeURIComponent(`/publications/${publication.slug}`)}`}
                className="border border-accent bg-accent px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-accent-contrast"
              >
                Sign In to Continue
              </Link>
            )}
          </div>
        </section>
      ) : (
        <div
          className={`mt-10 grid grid-cols-1 gap-12 ${
            layoutTemplate === "monograph" && rendered.headings.length > 0
              ? "lg:grid-cols-12"
              : "lg:grid-cols-12"
          }`}
        >
          {/* Optional Left TOC for Monographs */}
          {layoutTemplate === "monograph" && rendered.headings.length > 0 && (
            <aside className="lg:col-span-3">
              <div className="sticky top-8 border border-rule bg-surface p-5">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ornament">
                  Contents
                </p>
                <ul className="mt-4 space-y-2 border-t border-rule-subtle pt-3">
                  {rendered.headings.map((h) => (
                    <li key={h.id}>
                      <a
                        href={`#${h.id}`}
                        className="block font-serif text-sm text-ink-secondary hover:text-accent"
                      >
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          )}

          {/* Main Manuscript */}
          <div
            className={
              layoutTemplate === "monograph" && rendered.headings.length > 0
                ? "lg:col-span-9"
                : authCtx.user
                  ? "lg:col-span-8"
                  : "lg:col-span-10 lg:col-start-2"
            }
          >
            <div className="text-[18px]">{rendered.nodes}</div>

            <OrnamentRule className="my-12" />

            {/* Footnotes */}
            {publication.footnotes.length > 0 && (
              <section className="mb-12">
                <h2 className="font-mono text-[11px] uppercase tracking-[0.2em] text-ornament">
                  Footnotes
                </h2>
                <ol className="mt-4 space-y-3 border-t border-rule-subtle pt-4 font-serif text-sm leading-relaxed text-ink-secondary">
                  {publication.footnotes.map((fn) => (
                    <li key={fn.id} id={`fn-${fn.marker}`} className="flex gap-3">
                      <span className="font-mono text-xs text-accent">
                        [{fn.marker}]
                      </span>
                      <span>{fn.text}</span>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {/* Bibliography */}
            {publication.bibliography.length > 0 && (
              <section className="mb-12">
                <h2 className="font-mono text-[11px] uppercase tracking-[0.2em] text-ornament">
                  Bibliography
                </h2>
                <ul className="mt-4 space-y-3 border-t border-rule-subtle pt-4 font-serif text-sm leading-relaxed text-ink-secondary">
                  {publication.bibliography.map((bib) => (
                    <li key={bib.id}>
                      {bib.citation}{" "}
                      {bib.url && (
                        <a
                          href={bib.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono text-xs text-accent hover:underline"
                        >
                          [Source]
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {/* Right Marginalia & Reader Notes Sidebar (signed-in only) */}
          {Boolean(authCtx.user) &&
            !(layoutTemplate === "monograph" && rendered.headings.length > 0) && (
              <aside className="space-y-6 lg:col-span-4">
                <ReaderNotesPanel
                  publicationId={publication.id}
                  slug={publication.slug}
                  isSignedIn={Boolean(authCtx.user)}
                  initialNotes={readerNotes}
                />
              </aside>
            )}
        </div>
      )}

      {hasAccess &&
        Boolean(authCtx.user) &&
        layoutTemplate === "monograph" &&
        rendered.headings.length > 0 && (
          <div className="mt-12">
            <ReaderNotesPanel
              publicationId={publication.id}
              slug={publication.slug}
              isSignedIn={Boolean(authCtx.user)}
              initialNotes={readerNotes}
            />
          </div>
        )}
    </div>
  );
}
