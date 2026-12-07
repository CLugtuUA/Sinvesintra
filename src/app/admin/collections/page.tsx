import React from "react";
import { AdminSectionHeader } from "@/components/admin/AdminSectionHeader";
import { CollectionsManager } from "@/components/admin/CollectionsManager";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Collection } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminCollectionsPage() {
  const supabase = await createSupabaseServerClient();
  let collections: Collection[] = [];

  if (supabase) {
    const { data } = await supabase
      .from("collections")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    collections = (data as Collection[] | null) ?? [];
  }

  return (
    <div className="space-y-8">
      <AdminSectionHeader
        code="Taxonomy · Collections"
        title="Collections & Volumes"
        description="Curate thematic volumes and multi-publication sequences managed through the database."
      />
      <CollectionsManager initialCollections={collections} />
    </div>
  );
}
