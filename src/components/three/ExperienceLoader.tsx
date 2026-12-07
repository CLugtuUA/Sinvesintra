"use client";

import dynamic from "next/dynamic";
import type { SceneModel } from "@/types/database";

const ExperienceStageDynamic = dynamic(
  () =>
    import("@/components/three/ExperienceStage").then((m) => m.ExperienceStage),
  {
    ssr: false,
    loading: () => (
      <div className="archival-frame flex h-[480px] items-center justify-center sm:h-[580px]">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-ink-muted">
          Initializing 3D Spatial Apparatus...
        </p>
      </div>
    ),
  }
);

export function ExperienceLoader({ scenes }: { scenes: SceneModel[] }) {
  return <ExperienceStageDynamic scenes={scenes} />;
}
