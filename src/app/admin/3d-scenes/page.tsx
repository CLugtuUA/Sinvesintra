import React from "react";
import { AdminSectionHeader } from "@/components/admin/AdminSectionHeader";
import { SceneModelsManager } from "@/components/admin/SceneModelsManager";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { SceneModel } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function Admin3DScenesPage() {
  const supabase = await createSupabaseServerClient();
  let scenes: SceneModel[] = [];

  if (supabase) {
    const { data } = await supabase
      .from("scene_models")
      .select("*")
      .order("updated_at", { ascending: false });
    scenes = (data as SceneModel[] | null) ?? [];
  }

  return (
    <div className="space-y-8">
      <AdminSectionHeader
        code="Spatial · 3D Exhibition"
        title="3D Exhibition &amp; Model Mounting"
        description="Upload your own .glb/.gltf models to 3d-models storage or configure the built-in procedural Polyhedral Armillary with lighting and spatial annotations."
      />
      <SceneModelsManager initialScenes={scenes} />
    </div>
  );
}
