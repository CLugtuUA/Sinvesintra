import React from "react";
import { unstable_cache } from "next/cache";
import { ExperienceLoader } from "@/components/three/ExperienceLoader";
import { getCachedSiteConfig } from "@/lib/editorial/site-config";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import type { SceneModel } from "@/types/database";

export const dynamic = "force-dynamic";

const getCachedActiveScenes = unstable_cache(
  async (): Promise<SceneModel[]> => {
    try {
      const supabase = createSupabasePublicClient();
      if (!supabase) return [];
      const { data } = await supabase
        .from("scene_models")
        .select("*")
        .eq("is_active", true)
        .order("updated_at", { ascending: false });
      return (data as SceneModel[] | null) ?? [];
    } catch {
      return [];
    }
  },
  ["sinvesintra-active-scenes"],
  { revalidate: 60, tags: ["catalog"] }
);

export default async function ExperiencePage() {
  const [siteConfig, scenes] = await Promise.all([
    getCachedSiteConfig(),
    getCachedActiveScenes(),
  ]);

  const { copy } = siteConfig;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16">
      <header className="mb-10 border-b border-rule pb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ornament">
          Division IV · {copy.div_experience_title}
        </p>
        <h1 className="mt-3 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
          {copy.div_experience_title}
        </h1>
        <p className="mt-4 max-w-2xl font-serif text-base leading-relaxed text-ink-secondary">
          {copy.div_experience_summary}
        </p>
      </header>

      <ExperienceLoader scenes={scenes} />
    </div>
  );
}
