import React from "react";
import { EmptyArchiveNotice } from "@/components/layout/EmptyArchiveNotice";
import {
  type EnrichedVisualWork,
  VisualArchiveGallery,
} from "@/components/visual-archive/VisualArchiveGallery";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { VisualSeries, VisualWork } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function VisualArchivePage({
  searchParams,
}: {
  searchParams: Promise<{ series?: string }>;
}) {
  const params = await searchParams;
  const activeSeriesSlug = params.series?.trim() ?? "";

  let series: VisualSeries[] = [];
  let works: EnrichedVisualWork[] = [];

  try {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const [seriesRes, worksRes] = await Promise.all([
        supabase
          .from("visual_series")
          .select("*")
          .eq("status", "published")
          .order("sort_order")
          .order("title"),
        supabase
          .from("visual_works")
          .select("*, visual_series(title, slug, status), publications(slug, title, status)")
          .eq("status", "published")
          .order("sort_order")
          .order("created_at", { ascending: false }),
      ]);

      series = (seriesRes.data as VisualSeries[] | null) ?? [];
      const rawWorks = (worksRes.data ?? []) as Array<
        VisualWork & {
          visual_series: { title: string; slug: string; status: string } | null;
          publications: { slug: string; title: string; status: string } | null;
        }
      >;

      works = rawWorks
        .map((w) => ({
          ...w,
          series_title:
            w.visual_series?.status === "published" ? w.visual_series.title : null,
          series_slug:
            w.visual_series?.status === "published" ? w.visual_series.slug : null,
          linked_publication_slug:
            w.publications?.status === "published" ? w.publications.slug : null,
          linked_publication_title:
            w.publications?.status === "published" ? w.publications.title : null,
        }))
        .filter((w) => !activeSeriesSlug || w.series_slug === activeSeriesSlug);
    }
  } catch {
    series = [];
    works = [];
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16">
      <header className="mb-12 border-b border-rule pb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ornament">
          Division III · Visual Archive
        </p>
        <h1 className="mt-3 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
          Visual Archive
        </h1>
        <p className="mt-4 max-w-2xl font-serif text-base leading-relaxed text-ink-secondary">
          Archival plates, schematic figures, and speculative artwork cataloged with
          medium and provenance metadata.
        </p>
      </header>

      {works.length === 0 ? (
        <EmptyArchiveNotice
          code="Division III · Empty"
          title="No visual plates archived."
          description="Visual works and series uploaded in the Administrative Dashboard will be presented here for inspection."
          adminHref="/admin/visual-archive"
          adminLabel="Manage Visual Archive"
        />
      ) : (
        <VisualArchiveGallery
          series={series}
          works={works}
          activeSeriesSlug={activeSeriesSlug}
        />
      )}
    </div>
  );
}
