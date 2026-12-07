import React from "react";
import { AdminSectionHeader } from "@/components/admin/AdminSectionHeader";
import { PublicationTypesManager } from "@/components/admin/PublicationTypesManager";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { PublicationType } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminPublicationTypesPage() {
  const supabase = await createSupabaseServerClient();
  let types: PublicationType[] = [];

  if (supabase) {
    const { data } = await supabase
      .from("publication_types")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });
    types = (data as PublicationType[] | null) ?? [];
  }

  return (
    <div className="space-y-8">
      <AdminSectionHeader
        code="Taxonomy · Publication Types"
        title="Custom Publication Types"
        description="Define distinct structural formats, reader layout templates, and custom archival metadata schemas without hardcoding types in source code."
      />
      <PublicationTypesManager initialTypes={types} />
    </div>
  );
}
