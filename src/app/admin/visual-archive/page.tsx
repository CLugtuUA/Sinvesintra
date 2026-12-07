import React from "react";
import { AdminSectionHeader } from "@/components/admin/AdminSectionHeader";
import { VisualArchiveManager } from "@/components/admin/VisualArchiveManager";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Publication, VisualSeries, VisualWork } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminVisualArchivePage() {
  const supabase = await createSupabaseServerClient();
  let series: VisualSeries[] = [];
  let works: VisualWork[] = [];
  let publications: Array<Pick<Publication, "id" | "title">> = [];

  if (supabase) {
    const [seriesRes, worksRes, pubsRes] = await Promise.all([
      supabase.from("visual_series").select("*").order("sort_order").order("title"),
      supabase.from("visual_works").select("*").order("sort_order").order("created_at", { ascending: false }),
      supabase.from("publications").select("id, title").order("title"),
    ]);

    series = (seriesRes.data as VisualSeries[] | null) ?? [];
    works = (worksRes.data as VisualWork[] | null) ?? [];
    publications = (pubsRes.data as Array<Pick<Publication, "id" | "title">> | null) ?? [];
  }

  return (
    <div className="space-y-8">
      <AdminSectionHeader
        code="Curatorial · Visual Archive"
        title="Visual Plates &amp; Series"
        description="Upload archival plates, diagrams, and artworks to public-media storage, organize them by series, and link plates to published manuscripts."
      />
      <VisualArchiveManager
        initialSeries={series}
        initialWorks={works}
        publications={publications}
      />
    </div>
  );
}
