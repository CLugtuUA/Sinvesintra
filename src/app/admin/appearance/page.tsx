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
        code="Governance · Appearance"
        title="Default Atmosphere & Homepage"
        description="Configure the platform-wide default environment, base color tokens, and homepage prospectus copy."
      />
      <SiteAppearanceManager initialSettings={settings} />
    </div>
  );
}
