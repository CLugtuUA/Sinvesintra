"use client";

import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import { Pause, Play, RotateCcw } from "lucide-react";
import * as THREE from "three";
import { useAppearance } from "@/components/appearance/AppearanceProvider";
import {
  ExhibitionModelCanvas,
  type ExhibitionFigureKind,
} from "@/components/three/ExhibitionModelCanvas";
import { SinvesintraApparatus } from "@/components/three/SinvesintraApparatus";
import { UploadedGlbModel } from "@/components/three/UploadedGlbModel";
import { getPublicStorageUrl } from "@/lib/supabase/storage";
import type { SceneModel } from "@/types/database";

type ActiveMode =
  | { kind: "exhibition"; figure: ExhibitionFigureKind }
  | { kind: "armillary" }
  | { kind: "db"; sceneId: string };

interface ExhibitionMeta {
  id: ExhibitionFigureKind;
  numeral: string;
  label: string;
  subtitle: string;
}

const EXHIBITION_FIGURES: ExhibitionMeta[] = [
  {
    id: "whole",
    numeral: "I",
    label: "Becoming Whole",
    subtitle:
      "Four stacked octahedra suspended inside a glass double-pyramid boundary with polar nodes.",
  },
  {
    id: "dimension",
    numeral: "II",
    label: "Dimension",
    subtitle:
      "Nine-point diamond geometry morphing continuously into the enneagram; click numbered vertices to extend.",
  },
  {
    id: "symbol",
    numeral: "III",
    label: "Symbol",
    subtitle:
      "Nine-fold symmetry inscribed with triangle 3·6·9 and hexad 1·4·2·8·5·7.",
  },
  {
    id: "quaternio",
    numeral: "IV",
    label: "Quaternios",
    subtitle:
      "Dual opposing octahedra aligned along a vertical golden axis.",
  },
  {
    id: "groups",
    numeral: "V",
    label: "Groups",
    subtitle:
      "Harmonic, Object Relations, Hornevian, and Centers of Intelligence triad mappings.",
  },
];

type CameraPresetKey = "overview" | "zenith" | "equatorial" | "core";

const CAMERA_PRESETS: Record<CameraPresetKey, { label: string; pos: [number, number, number] }> = {
  overview: { label: "Overview", pos: [5.4, 3.2, 6.0] },
  zenith: { label: "Zenith", pos: [0.01, 7.2, 0.01] },
  equatorial: { label: "Equatorial", pos: [6.8, 0.35, 0] },
  core: { label: "Core", pos: [2.4, 1.4, 2.6] },
};

class WebGLErrorBoundary extends Component<
  { children: React.ReactNode; fallbackMessage: string },
  { hasError: boolean; errorText: string }
> {
  constructor(props: { children: React.ReactNode; fallbackMessage: string }) {
    super(props);
    this.state = { hasError: false, errorText: "" };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, errorText: error.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full items-center justify-center p-8 text-center">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-accent">
              3D Render Notice
            </p>
            <p className="mt-2 font-serif text-sm text-ink-secondary">
              {this.props.fallbackMessage}
            </p>
            <p className="mt-1 font-mono text-xs text-ink-muted">{this.state.errorText}</p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function CameraController({
  preset,
  triggerCount,
}: {
  preset: CameraPresetKey;
  triggerCount: number;
}) {
  const { camera } = useThree();
  const initializedRef = useRef(false);

  useEffect(() => {
    if (!initializedRef.current && triggerCount === 0) {
      initializedRef.current = true;
      return;
    }
    const targetPos = CAMERA_PRESETS[preset].pos;
    camera.position.set(targetPos[0], targetPos[1], targetPos[2]);
    camera.lookAt(0, 0, 0);
  }, [preset, triggerCount, camera]);

  return null;
}

function checkWebGLAvailable(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

export function ExperienceStage({
  scenes,
}: {
  scenes: SceneModel[];
}) {
  const { state, resolvedTokens } = useAppearance();

  const [mode, setMode] = useState<ActiveMode>(() =>
    scenes.length > 0 && scenes[0].source_type === "uploaded_glb"
      ? { kind: "db", sceneId: scenes[0].id }
      : { kind: "exhibition", figure: "whole" }
  );

  const [isPlaying, setIsPlaying] = useState(true);
  const [warp, setWarp] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);
  const [speed, setSpeed] = useState(0.65);
  const [expansion, setExpansion] = useState(1.0);
  const [wireframeMode, setWireframeMode] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetKey>("overview");
  const [cameraTrigger, setCameraTrigger] = useState(0);
  const [activeAnnotationId, setActiveAnnotationId] = useState<string | null>(null);
  const [webglReady] = useState(() => checkWebGLAvailable());

  const activeDbScene = useMemo(
    () =>
      mode.kind === "db"
        ? scenes.find((s) => s.id === mode.sceneId) ?? null
        : null,
    [mode, scenes]
  );

  const activeExhibitionMeta = useMemo(
    () =>
      mode.kind === "exhibition"
        ? EXHIBITION_FIGURES.find((f) => f.id === mode.figure) ?? EXHIBITION_FIGURES[0]
        : null,
    [mode]
  );

  const glbUrl = useMemo(() => {
    if (
      activeDbScene?.source_type === "uploaded_glb" &&
      activeDbScene.model_storage_path
    ) {
      return getPublicStorageUrl("3d-models", activeDbScene.model_storage_path);
    }
    return null;
  }, [activeDbScene]);

  const annotations = useMemo(() => activeDbScene?.annotations ?? [], [activeDbScene]);
  const selectedAnnotation = useMemo(
    () => annotations.find((a) => a.id === activeAnnotationId) ?? null,
    [annotations, activeAnnotationId]
  );

  const ambientIntensity =
    typeof activeDbScene?.lighting_config?.ambientIntensity === "number"
      ? activeDbScene.lighting_config.ambientIntensity
      : state.environment === "esoteric"
        ? 0.45
        : 0.75;

  const keyIntensity =
    typeof activeDbScene?.lighting_config?.keyIntensity === "number"
      ? activeDbScene.lighting_config.keyIntensity
      : 1.75;

  return (
    <div className="space-y-6">
      {/* Unified Exhibition & Apparatus Selector */}
      <div className="flex flex-wrap items-center gap-2 border-b border-rule-subtle pb-4">
        <span className="mr-2 font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted">
          Exhibition Plates:
        </span>

        {EXHIBITION_FIGURES.map((fig) => {
          const active = mode.kind === "exhibition" && mode.figure === fig.id;
          return (
            <button
              key={fig.id}
              type="button"
              onClick={() => {
                setMode({ kind: "exhibition", figure: fig.id });
                setActiveAnnotationId(null);
              }}
              className={`border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors ${
                active
                  ? "border-accent bg-accent text-accent-contrast"
                  : "border-rule bg-ground text-ink-secondary hover:border-accent"
              }`}
            >
              {fig.numeral}. {fig.label}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => {
            setMode({ kind: "armillary" });
            setActiveAnnotationId(null);
          }}
          className={`border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors ${
            mode.kind === "armillary"
              ? "border-accent bg-accent text-accent-contrast"
              : "border-rule bg-ground text-ink-secondary hover:border-accent"
          }`}
        >
          VI. Polyhedral Armillary
        </button>

        {scenes.map((scene) => {
          const active = mode.kind === "db" && mode.sceneId === scene.id;
          return (
            <button
              key={scene.id}
              type="button"
              onClick={() => {
                setMode({ kind: "db", sceneId: scene.id });
                setActiveAnnotationId(null);
              }}
              className={`border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors ${
                active
                  ? "border-accent bg-accent text-accent-contrast"
                  : "border-rule bg-ground text-ink-secondary hover:border-accent"
              }`}
            >
              {scene.title}
            </button>
          );
        })}
      </div>

      {/* Main Chamber Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Interactive WebGL Viewport */}
        <div className="archival-frame relative h-[480px] overflow-hidden sm:h-[580px] lg:col-span-8">
          {!webglReady ? (
            <div className="flex h-full items-center justify-center p-8 text-center">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-ornament">
                  WebGL Unavailable
                </p>
                <p className="mt-2 max-w-md font-serif text-sm text-ink-secondary">
                  This browser context does not expose hardware or software WebGL
                  acceleration.
                </p>
              </div>
            </div>
          ) : (
            <WebGLErrorBoundary fallbackMessage="Unable to initialize the 3D apparatus or load the configured model.">
              {mode.kind === "exhibition" ? (
                <ExhibitionModelCanvas
                  kind={mode.figure}
                  spin={isPlaying}
                  warp={warp}
                  resetSignal={resetSignal}
                />
              ) : (
                <Canvas
                  dpr={[1, 2]}
                  camera={{ position: CAMERA_PRESETS.overview.pos, fov: 42 }}
                  gl={{ antialias: true, powerPreference: "high-performance" }}
                  onCreated={({ gl }) => {
                    gl.toneMapping = THREE.ACESFilmicToneMapping;
                  }}
                >
                  <color attach="background" args={[resolvedTokens.bgPrimary]} />
                  <ambientLight intensity={ambientIntensity} />
                  <directionalLight
                    position={[6, 8, 5]}
                    intensity={keyIntensity}
                    color={state.environment === "esoteric" ? "#ffe9c4" : "#ffffff"}
                  />
                  <pointLight
                    position={[-5, -3, -4]}
                    intensity={0.7}
                    color={resolvedTokens.accent}
                  />

                  <CameraController preset={cameraPreset} triggerCount={cameraTrigger} />

                  <Suspense fallback={null}>
                    {glbUrl ? (
                      <UploadedGlbModel
                        url={glbUrl}
                        isPlaying={isPlaying}
                        speed={speed}
                        wireframeMode={wireframeMode}
                      />
                    ) : (
                      <SinvesintraApparatus
                        accentColor={resolvedTokens.accent}
                        ornamentColor={resolvedTokens.ornament}
                        inkColor={resolvedTokens.textPrimary}
                        isPlaying={isPlaying}
                        speed={speed}
                        expansion={expansion}
                        wireframeMode={wireframeMode}
                      />
                    )}
                  </Suspense>

                  {annotations.map((ann, idx) => (
                    <Html key={ann.id} position={ann.position} center distanceFactor={8}>
                      <button
                        type="button"
                        onClick={() => setActiveAnnotationId(ann.id)}
                        className="border border-accent bg-elevated px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-ink hover:bg-accent hover:text-accent-contrast"
                      >
                        {idx + 1}. {ann.label}
                      </button>
                    </Html>
                  ))}

                  <OrbitControls
                    enableDamping
                    dampingFactor={0.07}
                    minDistance={2.2}
                    maxDistance={14}
                  />
                </Canvas>
              )}
            </WebGLErrorBoundary>
          )}

          {/* Viewport Overlay Telemetry */}
          <div className="pointer-events-none absolute top-4 left-4 max-w-[calc(100%-2rem)] border border-rule bg-elevated/90 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
            {mode.kind === "exhibition"
              ? `Exhibition · ${activeExhibitionMeta?.label}`
              : glbUrl
                ? `Model: ${activeDbScene?.title}`
                : "Procedural Apparatus · Polyhedral Armillary"}
          </div>
        </div>

        {/* Instrument Control Sheet */}
        <aside className="archival-frame flex flex-col justify-between p-6 lg:col-span-4">
          <div className="space-y-6">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ornament">
                Chamber Controls
              </p>
              <h2 className="mt-1 font-display text-2xl font-medium text-ink">
                {mode.kind === "exhibition"
                  ? activeExhibitionMeta?.label
                  : activeDbScene?.title ?? "Polyhedral Armillary"}
              </h2>
              <p className="mt-2 font-serif text-sm leading-relaxed text-ink-secondary">
                {mode.kind === "exhibition"
                  ? activeExhibitionMeta?.subtitle
                  : activeDbScene?.description ||
                    "A procedural astrolabe and nested Platonic apparatus synchronized with your active Academic or Esoteric palette."}
              </p>
            </div>

            {/* Playback & Mode-Specific Controls */}
            <div className="grid grid-cols-2 gap-2 border-t border-rule-subtle pt-4">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className={`inline-flex items-center justify-center gap-1.5 border border-rule bg-surface px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-ink hover:border-accent ${
                  mode.kind === "exhibition" ? "col-span-2" : ""
                }`}
              >
                {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                <span>{isPlaying ? "Pause Motion" : "Resume Motion"}</span>
              </button>

              {mode.kind !== "exhibition" && (
                <button
                  type="button"
                  onClick={() => setWireframeMode((w) => !w)}
                  className={`border px-3 py-2 font-mono text-[10px] uppercase tracking-wider ${
                    wireframeMode
                      ? "border-accent bg-accent text-accent-contrast"
                      : "border-rule bg-surface text-ink hover:border-accent"
                  }`}
                >
                  Wireframe
                </button>
              )}
            </div>

            {/* Dimension Diamond <-> Enneagram Morph Slider */}
            {mode.kind === "exhibition" && mode.figure === "dimension" && (
              <div className="space-y-2 border-t border-rule-subtle pt-4">
                <div className="flex justify-between font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  <span>Diamond</span>
                  <span>{(warp * 100).toFixed(0)}%</span>
                  <span>Enneagram</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.005}
                  value={warp}
                  onChange={(e) => setWarp(Number(e.target.value))}
                  aria-label="Warp the diamond into the enneagram"
                  className="w-full accent-[var(--color-accent)]"
                />
                <p className="font-serif text-xs text-ink-muted">
                  Click any numbered vertex node in the viewport to extend or inspect
                  its axis.
                </p>
              </div>
            )}

            {/* Armillary / GLB Sliders & Camera Presets */}
            {mode.kind !== "exhibition" && (
              <>
                <div className="space-y-4 border-t border-rule-subtle pt-4">
                  <div>
                    <div className="flex justify-between font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                      <label htmlFor="speed-range">Angular Velocity</label>
                      <span>{speed.toFixed(2)}×</span>
                    </div>
                    <input
                      id="speed-range"
                      type="range"
                      min={0.1}
                      max={2}
                      step={0.05}
                      value={speed}
                      onChange={(e) => setSpeed(Number(e.target.value))}
                      className="mt-1.5 w-full accent-[var(--color-accent)]"
                    />
                  </div>

                  {!glbUrl && (
                    <div>
                      <div className="flex justify-between font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                        <label htmlFor="expansion-range">Gimbal Expansion</label>
                        <span>{expansion.toFixed(2)}×</span>
                      </div>
                      <input
                        id="expansion-range"
                        type="range"
                        min={0.7}
                        max={1.4}
                        step={0.05}
                        value={expansion}
                        onChange={(e) => setExpansion(Number(e.target.value))}
                        className="mt-1.5 w-full accent-[var(--color-accent)]"
                      />
                    </div>
                  )}
                </div>

                <div className="border-t border-rule-subtle pt-4">
                  <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
                    Camera Viewpoints
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {(Object.keys(CAMERA_PRESETS) as CameraPresetKey[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          setCameraPreset(key);
                          setCameraTrigger((c) => c + 1);
                        }}
                        className={`border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider ${
                          cameraPreset === key
                            ? "border-accent bg-surface text-accent"
                            : "border-rule-subtle bg-ground text-ink-secondary hover:border-rule"
                        }`}
                      >
                        {CAMERA_PRESETS[key].label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Interaction hint for Exhibition */}
            {mode.kind === "exhibition" && (
              <div className="border-t border-rule-subtle pt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                Drag to orbit · Scroll to zoom · Hover or click numbered nodes
              </div>
            )}

            {/* Active Spatial Annotation */}
            {selectedAnnotation && (
              <div className="border border-ornament bg-surface p-3.5">
                <p className="font-mono text-[10px] uppercase tracking-wider text-ornament">
                  {selectedAnnotation.label}
                </p>
                <p className="mt-1 font-serif text-xs leading-relaxed text-ink">
                  {selectedAnnotation.note}
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setIsPlaying(true);
              setWarp(0);
              setResetSignal((s) => s + 1);
              setSpeed(0.65);
              setExpansion(1.0);
              setWireframeMode(false);
              setCameraPreset("overview");
              setCameraTrigger((c) => c + 1);
              setActiveAnnotationId(null);
            }}
            className="mt-6 inline-flex items-center justify-center gap-1.5 border border-rule-subtle px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-ink-secondary hover:border-rule hover:text-ink"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset View</span>
          </button>
        </aside>
      </div>
    </div>
  );
}
