import React from "react";
import { AdminSectionHeader } from "@/components/admin/AdminSectionHeader";
import {
  type AdminPublicationRow,
  PublicationsManager,
} from "@/components/admin/PublicationsManager";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  Category,
  Collection,
  Publication,
  PublicationType,
} from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminPublicationsPage() {
  const supabase = await createSupabaseServerClient();

  let publications: AdminPublicationRow[] = [];
  let types: PublicationType[] = [];
  let categories: Category[] = [];
  let collections: Collection[] = [];

  if (supabase) {
    const [pubsRes, typesRes, catsRes, colsRes, pubCatsRes, colItemsRes] =
      await Promise.all([
        supabase
          .from("publications")
          .select("*")
          .order("updated_at", { ascending: false }),
        supabase.from("publication_types").select("*").order("sort_order").order("name"),
        supabase.from("categories").select("*").order("sort_order").order("name"),
        supabase.from("collections").select("*").order("sort_order").order("title"),
        supabase.from("publication_categories").select("publication_id, category_id"),
        supabase.from("collection_items").select("publication_id, collection_id"),
      ]);

    const catMap = new Map<string, string[]>();
    for (const row of pubCatsRes.data ?? []) {
      const list = catMap.get(row.publication_id) ?? [];
      list.push(row.category_id);
      catMap.set(row.publication_id, list);
    }

    const colMap = new Map<string, string[]>();
    for (const row of colItemsRes.data ?? []) {
      const list = colMap.get(row.publication_id) ?? [];
      list.push(row.collection_id);
      colMap.set(row.publication_id, list);
    }

    publications = ((pubsRes.data as Publication[] | null) ?? []).map((p) => ({
      ...p,
      category_ids: catMap.get(p.id) ?? [],
      collection_ids: colMap.get(p.id) ?? [],
    }));

    types = (typesRes.data as PublicationType[] | null) ?? [];
    categories = (catsRes.data as Category[] | null) ?? [];
    collections = (colsRes.data as Collection[] | null) ?? [];
  }

  return (
    <div className="space-y-8">
      <AdminSectionHeader
        code="Editorial · Manuscripts"
        title="Publications Studio"
        description="Author, classify, and publish essays, monographs, folios, and structured notes with footnotes, bibliography, and custom type metadata."
      />
      <PublicationsManager
        initialPublications={publications}
        types={types}
        categories={categories}
        collections={collections}
      />
    </div>
  );
}
