import React from "react";
import { unstable_cache } from "next/cache";
import { EmptyArchiveNotice } from "@/components/layout/EmptyArchiveNotice";
import {
  type EnrichedVisualWork,
  VisualArchiveGallery,
} from "@/components/visual-archive/VisualArchiveGallery";
import { getCachedSiteConfig } from "@/lib/editorial/site-config";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import type { VisualSeries, VisualWork } from "@/types/database";

export const dynamic = "force-dynamic";

const getCachedVisualArchive = unstable_cache(
  async (): Promise<{ series: VisualSeries[]; works: EnrichedVisualWork[] }> => {
    try {
      const supabase = createSupabasePublicClient();
      if (!supabase) return { series: [], works: [] };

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

      if (seriesRes.error || worksRes.error) {
        throw new Error(seriesRes.error?.message ?? worksRes.error?.message);
      }

      const series = (seriesRes.data as VisualSeries[] | null) ?? [];
      const rawWorks = (worksRes.data ?? []) as Array<
        VisualWork & {
          visual_series: { title: string; slug: string; status: string } | null;
          publications: { slug: string; title: string; status: string } | null;
        }
      >;
      const videoProductIds = rawWorks.flatMap((work) =>
        work.video_product_id ? [work.video_product_id] : []
      );
      const videoProducts =
        videoProductIds.length > 0
          ? await supabase
              .from("bookstore_products")
              .select("id, price_cents, currency")
              .in("id", videoProductIds)
              .eq("product_type", "video")
              .eq("status", "published")
          : null;

      if (videoProducts?.error) {
        throw new Error(videoProducts.error.message);
      }
      const productById = new Map(
        (videoProducts?.data ?? []).map((product) => [product.id, product])
      );

      const works: EnrichedVisualWork[] = rawWorks.map((w) => ({
        ...w,
        video_price_cents: productById.get(w.video_product_id ?? "")?.price_cents ?? 0,
        video_currency: productById.get(w.video_product_id ?? "")?.currency ?? "USD",
        series_title:
          w.visual_series?.status === "published" ? w.visual_series.title : null,
        series_slug:
          w.visual_series?.status === "published" ? w.visual_series.slug : null,
        linked_publication_slug:
          w.publications?.status === "published" ? w.publications.slug : null,
        linked_publication_title:
          w.publications?.status === "published" ? w.publications.title : null,
      }));

      return { series, works };
    } catch (error) {
      console.error("Unable to load public visual archive.", error);
      return { series: [], works: [] };
    }
  },
  ["sinvesintra-visual-archive"],
  { revalidate: 60, tags: ["catalog"] }
);

export default async function VisualArchivePage({
  searchParams,
}: {
  searchParams: Promise<{ series?: string }>;
}) {
  const params = await searchParams;
  const activeSeriesSlug = params.series?.trim() ?? "";

  const [siteConfig, archive] = await Promise.all([
    getCachedSiteConfig(),
    getCachedVisualArchive(),
  ]);
  const { copy } = siteConfig;
  const series = archive.series;
  const works = archive.works.filter(
    (w) => !activeSeriesSlug || w.series_slug === activeSeriesSlug
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16">
      <header className="mb-12 border-b border-rule pb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ornament">
          Division III · {copy.div_visual_title}
        </p>
        <h1 className="mt-3 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
          {copy.div_visual_title}
        </h1>
        <p className="mt-4 max-w-2xl font-serif text-base leading-relaxed text-ink-secondary">
          {copy.div_visual_summary}
        </p>
      </header>

      {works.length === 0 ? (
        <EmptyArchiveNotice
          code="Division III · Empty"
          title="No visual works archived."
          description="Images and short films uploaded in the Administrative Dashboard will be presented here for inspection."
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
