import React from "react";
import { AdminSectionHeader } from "@/components/admin/AdminSectionHeader";
import { VisualArchiveManager } from "@/components/admin/VisualArchiveManager";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Publication, VisualSeries, VisualWork } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminVisualArchivePage() {
  const supabase = await createSupabaseServerClient();
  let series: VisualSeries[] = [];
  let works: Array<VisualWork & { video_price_cents: number; video_currency: string }> = [];
  let publications: Array<Pick<Publication, "id" | "title">> = [];

  if (supabase) {
    const [seriesRes, worksRes, pubsRes] = await Promise.all([
      supabase.from("visual_series").select("*").order("sort_order").order("title"),
      supabase.from("visual_works").select("*").order("sort_order").order("created_at", { ascending: false }),
      supabase.from("publications").select("id, title").order("title"),
    ]);

    series = (seriesRes.data as VisualSeries[] | null) ?? [];
    const rawWorks = (worksRes.data as VisualWork[] | null) ?? [];
    const videoProductIds = rawWorks.flatMap((work) =>
      work.video_product_id ? [work.video_product_id] : []
    );
    const videoProducts =
      videoProductIds.length > 0
        ? await supabase
            .from("bookstore_products")
            .select("id, price_cents, currency")
            .in("id", videoProductIds)
        : null;

    if (videoProducts?.error) {
      throw new Error(`Unable to load film pricing: ${videoProducts.error.message}`);
    }

    const productById = new Map(
      (videoProducts?.data ?? []).map((product) => [product.id, product])
    );
    works = rawWorks.map((work) => {
      const product = work.video_product_id
        ? productById.get(work.video_product_id)
        : undefined;
      return {
        ...work,
        video_price_cents: product?.price_cents ?? 0,
        video_currency: product?.currency ?? "USD",
      };
    });
    publications = (pubsRes.data as Array<Pick<Publication, "id" | "title">> | null) ?? [];
  }

  return (
    <div className="space-y-8">
      <AdminSectionHeader
        code="Curatorial · Visual Archive"
        title="Visual Works, Films &amp; Series"
        description="Upload images and large MP4/WebM films, manage free or paid playback, organize visual works into series, and link them to published manuscripts."
      />
      <VisualArchiveManager
        initialSeries={series}
        initialWorks={works}
        publications={publications}
      />
    </div>
  );
}
