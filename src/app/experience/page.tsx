import React from "react";
import { ExperienceLoader } from "@/components/three/ExperienceLoader";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { SceneModel } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ExperiencePage() {
  let scenes: SceneModel[] = [];

  try {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data } = await supabase
        .from("scene_models")
        .select("*")
        .eq("is_active", true)
        .order("updated_at", { ascending: false });
      scenes = (data as SceneModel[] | null) ?? [];
    }
  } catch {
    scenes = [];
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16">
      <header className="mb-10 border-b border-rule pb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ornament">
          Division IV · 3D Apparatus
        </p>
        <h1 className="mt-3 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
          Spatial Study Chamber
        </h1>
        <p className="mt-4 max-w-2xl font-serif text-base leading-relaxed text-ink-secondary">
          Interactive 3D exhibition featuring Becoming Whole, Dimension, Symbol,
          Quaternios, and Groups alongside the Polyhedral Armillary and custom
          uploaded .glb/.gltf models.
        </p>
      </header>

      <ExperienceLoader scenes={scenes} />
    </div>
  );
}
