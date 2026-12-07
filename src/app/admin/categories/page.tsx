import React from "react";
import { AdminSectionHeader } from "@/components/admin/AdminSectionHeader";
import { CategoriesManager } from "@/components/admin/CategoriesManager";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Category } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const supabase = await createSupabaseServerClient();
  let categories: Category[] = [];

  if (supabase) {
    const { data } = await supabase
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });
    categories = (data as Category[] | null) ?? [];
  }

  return (
    <div className="space-y-8">
      <AdminSectionHeader
        code="Taxonomy · Categories"
        title="Publication Categories"
        description="Manage scholarly disciplines and optional hierarchical sub-categories used to organize the writing archive."
      />
      <CategoriesManager initialCategories={categories} />
    </div>
  );
}
