import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EmptyArchiveNotice } from "@/components/layout/EmptyArchiveNotice";
import { OrnamentRule } from "@/components/layout/OrnamentRule";
import { PublicationEntryRow } from "@/components/publications/PublicationEntryRow";
import { getPublishedPublications } from "@/lib/editorial/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const PLATFORM_DIVISIONS = [
  {
    numeral: "I",
    title: "Writing Archive",
    href: "/archive",
    summary:
      "Database-indexed essays, monographs, and treatises organized by dynamic categories and custom publication types.",
  },
  {
    numeral: "II",
    title: "Collections",
    href: "/collections",
    summary:
      "Curated multi-work volumes and thematic series assembled and sequenced in the administrative pressroom.",
  },
  {
    numeral: "III",
    title: "Visual Archive",
    href: "/visual-archive",
    summary:
      "Archival plates, diagrams, and speculative artworks cataloged with provenance and medium records.",
  },
  {
    numeral: "IV",
    title: "3D Apparatus",
    href: "/experience",
    summary:
      "Interactive spatial study chamber supporting bespoke procedural instruments and custom uploaded 3D models.",
  },
  {
    numeral: "V",
    title: "Digital Bookstore",
    href: "/bookstore",
    summary:
      "Complete digital editions and monographs fulfilled through PayPal with authenticated library entitlements.",
  },
  {
    numeral: "VI",
    title: "Newsletter",
    href: "/newsletter",
    summary:
      "Periodic dispatches announcing newly cataloged publications, visual plates, and archival releases.",
  },
];

async function getHomepageData() {
  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return {
        counts: { publications: 0, collections: 0, visualWorks: 0 },
        prospectusHeading: null as string | null,
        prospectusSummary: null as string | null,
      };
    }

    const [pubs, cols, visuals, settings] = await Promise.all([
      supabase
        .from("publications")
        .select("*", { count: "exact", head: true })
        .eq("status", "published"),
      supabase
        .from("collections")
        .select("*", { count: "exact", head: true })
        .eq("status", "published"),
      supabase
        .from("visual_works")
        .select("*", { count: "exact", head: true })
        .eq("status", "published"),
      supabase.from("site_settings").select("homepage_config").eq("id", 1).maybeSingle(),
    ]);

    const hp = (settings.data?.homepage_config ?? {}) as Record<string, unknown>;

    return {
      counts: {
        publications: pubs.error ? 0 : (pubs.count ?? 0),
        collections: cols.error ? 0 : (cols.count ?? 0),
        visualWorks: visuals.error ? 0 : (visuals.count ?? 0),
      },
      prospectusHeading:
        typeof hp.prospectus_heading === "string" && hp.prospectus_heading.trim()
          ? hp.prospectus_heading
          : null,
      prospectusSummary:
        typeof hp.prospectus_summary === "string" && hp.prospectus_summary.trim()
          ? hp.prospectus_summary
          : null,
    };
  } catch {
    return {
      counts: { publications: 0, collections: 0, visualWorks: 0 },
      prospectusHeading: null as string | null,
      prospectusSummary: null as string | null,
    };
  }
}

export default async function HomePage() {
  const [{ counts, prospectusHeading, prospectusSummary }, recentPublications] =
    await Promise.all([getHomepageData(), getPublishedPublications({ limit: 5 })]);
  const isEmpty =
    counts.publications === 0 && counts.collections === 0 && counts.visualWorks === 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16">
      {/* Opening Folio Header */}
      <section className="grid grid-cols-1 gap-10 border-b border-rule pb-14 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ornament">
            Folio I · Editorial Prospectus
          </p>
          <h1 className="mt-4 font-display text-4xl font-medium leading-[1.08] tracking-tight text-ink sm:text-6xl">
            {prospectusHeading ??
              "Philosophy, psychology, metaphysics, esoteric studies, and visual inquiry."}
          </h1>
          <p className="mt-6 max-w-2xl font-serif text-lg leading-relaxed text-ink-secondary">
            {prospectusSummary ??
              "Analytical Musings of Sinvesintra is structured as an independent scholarly archive and reading chamber. Every publication, taxonomy, collection, visual plate, and edition is governed directly through its administrative catalog."}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/archive"
              className="inline-flex items-center gap-2 border border-accent bg-accent px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-accent-contrast transition-opacity hover:opacity-90"
            >
              <span>Inspect Archive</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
            </Link>
            <Link
              href="/experience"
              className="inline-flex items-center gap-2 border border-rule bg-elevated px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-ink transition-colors hover:border-accent"
            >
              <span>Enter 3D Apparatus</span>
            </Link>
          </div>
        </div>

        {/* Archival Ledger Box */}
        <aside className="archival-frame flex flex-col justify-between p-6 lg:col-span-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ornament">
              Archive Registry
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
            All catalog totals reflect live database records governed through the
            administrative pressroom.
          </p>
        </aside>
      </section>

      {/* Empty Archive State Notice or Recent Publications */}
      {isEmpty ? (
        <section className="py-14">
          <EmptyArchiveNotice
            code="Catalog Status · Empty"
            title="The publication archive awaits its inaugural entry."
            description="No essays, monographs, categories, or collections have been published yet. Use the Administrative Dashboard to define publication types, categories, collections, and editions."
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

      <OrnamentRule className="my-4" />

      {/* Modular Architecture Directory */}
      <section className="pt-12" aria-labelledby="divisions-heading">
        <div className="mb-8 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ornament">
              System Architecture
            </p>
            <h2
              id="divisions-heading"
              className="mt-1 font-display text-3xl font-medium text-ink"
            >
              Platform Divisions
            </h2>
          </div>
          <p className="font-serif text-sm text-ink-muted">
            Switch between Academic and Esoteric environments or customize tokens via the
            Atelier panel.
          </p>
        </div>

        <div className="grid grid-cols-1 border-t border-l border-rule md:grid-cols-2 lg:grid-cols-3">
          {PLATFORM_DIVISIONS.map((division) => (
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
