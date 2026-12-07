import React from "react";
import { AdminSectionHeader } from "@/components/admin/AdminSectionHeader";
import { SiteAppearanceManager } from "@/components/admin/SiteAppearanceManager";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { SiteSettings } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminAppearancePage() {
  const supabase = await createSupabaseServerClient();
  let settings: SiteSettings | null = null;

  if (supabase) {
    const { data } = await supabase
      .from("site_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();
    settings = (data as SiteSettings | null) ?? null;
  }

  return (
    <div className="space-y-8">
      <AdminSectionHeader
        code="Governance · Identity &amp; Copy"
        title="Site Texts, Elements &amp; Theme"
        description="Edit every masthead title, navigation label, prospectus block, division summary, footer colophon, and default visual atmosphere from one place."
      />
      <SiteAppearanceManager initialSettings={settings} />
    </div>
  );
}
