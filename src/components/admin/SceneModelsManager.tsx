"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import {
  deleteSceneModelAction,
  upsertSceneModelAction,
} from "@/app/admin/actions";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { toSlug } from "@/lib/utils/slug";
import type { SceneModel } from "@/types/database";

interface SceneModelsManagerProps {
  initialScenes: SceneModel[];
}

interface DraftAnnotation {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  note: string;
}

const EMPTY_FORM = {
  id: undefined as string | undefined,
  title: "",
  slug: "",
  description: "",
  source_type: "procedural" as "procedural" | "uploaded_glb",
  model_storage_path: "",
  ambientIntensity: 0.55,
  keyIntensity: 1.6,
  is_active: true,
};

export function SceneModelsManager({
  initialScenes,
}: SceneModelsManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [form, setForm] = useState(EMPTY_FORM);
  const [slugTouched, setSlugTouched] = useState(false);
  const [annotations, setAnnotations] = useState<DraftAnnotation[]>([]);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function resetForm() {
    setForm(EMPTY_FORM);
    setSlugTouched(false);
    setAnnotations([]);
  }

  function loadForEdit(scene: SceneModel) {
    const lighting = scene.lighting_config as Record<string, unknown>;
    setForm({
      id: scene.id,
      title: scene.title,
      slug: scene.slug,
      description: scene.description,
      source_type: scene.source_type,
      model_storage_path: scene.model_storage_path ?? "",
      ambientIntensity:
        typeof lighting?.ambientIntensity === "number" ? lighting.ambientIntensity : 0.55,
      keyIntensity:
        typeof lighting?.keyIntensity === "number" ? lighting.keyIntensity : 1.6,
      is_active: scene.is_active,
    });
    setSlugTouched(true);
    setAnnotations(
      (scene.annotations ?? []).map((a) => ({
        id: a.id,
        label: a.label,
        x: a.position[0] ?? 0,
        y: a.position[1] ?? 0,
        z: a.position[2] ?? 0,
        note: a.note,
      }))
    );
    setFeedback(null);
    setError(null);
  }

  async function handleModelUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const ext = file.name.split(".").pop()?.toLowerCase() || "glb";
      const filePath = `scenes/${Date.now()}-${toSlug(file.name.replace(/\.[^.]+$/, ""))}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from("3d-models")
        .upload(filePath, file, { upsert: true });

      if (uploadErr) {
        setError(uploadErr.message);
      } else {
        setForm((prev) => ({
          ...prev,
          source_type: "uploaded_glb",
          model_storage_path: filePath,
        }));
        setFeedback("3D model uploaded to 3d-models bucket.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setError(null);

    startTransition(async () => {
      const res = await upsertSceneModelAction({
        id: form.id,
        title: form.title,
        slug: form.slug,
        description: form.description,
        source_type: form.source_type,
        model_storage_path:
          form.source_type === "uploaded_glb" ? form.model_storage_path || null : null,
        lighting_config: {
          ambientIntensity: form.ambientIntensity,
          keyIntensity: form.keyIntensity,
        },
        annotations: annotations.map((a) => ({
          id: a.id,
          label: a.label,
          position: [Number(a.x) || 0, Number(a.y) || 0, Number(a.z) || 0],
          note: a.note,
        })),
        is_active: form.is_active,
      });

      if (!res.ok) {
        setError(res.error);
        return;
      }

      setFeedback(res.message ?? "Saved.");
      resetForm();
      router.refresh();
    });
  }

  return (
    <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="archival-frame space-y-4 p-6 xl:col-span-6"
      >
        <div className="flex items-center justify-between border-b border-rule-subtle pb-3">
          <h2 className="font-display text-2xl font-medium text-ink">
            {form.id ? "Edit 3D Scene" : "Configure 3D Exhibition Scene"}
          </h2>
          {form.id && (
            <button
              type="button"
              onClick={resetForm}
              className="font-mono text-[11px] uppercase tracking-wider text-accent hover:underline"
            >
              New Scene
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
              Scene Title
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => {
                const title = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  title,
                  slug: slugTouched ? prev.slug : toSlug(title),
                }));
              }}
              className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-serif text-sm text-ink"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
              Slug
            </label>
            <input
              type="text"
              required
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true);
                setForm((prev) => ({ ...prev, slug: e.target.value }));
              }}
              className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-mono text-xs text-ink"
            />
          </div>
        </div>

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
            Model Source
          </label>
          <select
            value={form.source_type}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                source_type: e.target.value as "procedural" | "uploaded_glb",
              }))
            }
            className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-mono text-xs text-ink"
          >
            <option value="procedural">Built-in Procedural Polyhedral Armillary</option>
            <option value="uploaded_glb">Uploaded Custom 3D Model (.glb / .gltf)</option>
          </select>
        </div>

        {form.source_type === "uploaded_glb" && (
          <div className="border border-rule-subtle bg-surface p-4">
            <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
              Upload .glb / .gltf File (3d-models bucket)
            </label>
            <input
              type="file"
              accept=".glb,.gltf"
              disabled={uploading}
              onChange={handleModelUpload}
              className="mt-1.5 block w-full font-mono text-xs text-ink-secondary"
            />
            <input
              type="text"
              placeholder="Storage path or direct URL"
              value={form.model_storage_path}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, model_storage_path: e.target.value }))
              }
              className="mt-2 w-full border border-rule bg-ground px-3 py-1.5 font-mono text-xs text-ink"
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
              Ambient Intensity
            </label>
            <input
              type="number"
              step="0.05"
              min={0}
              max={3}
              value={form.ambientIntensity}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  ambientIntensity: Number(e.target.value) || 0.55,
                }))
              }
              className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-mono text-xs text-ink"
            />
          </div>
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
              Key Light Intensity
            </label>
            <input
              type="number"
              step="0.05"
              min={0}
              max={5}
              value={form.keyIntensity}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  keyIntensity: Number(e.target.value) || 1.6,
                }))
              }
              className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-mono text-xs text-ink"
            />
          </div>
        </div>

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
            Description
          </label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, description: e.target.value }))
            }
            className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-serif text-sm text-ink"
          />
        </div>

        {/* Spatial Annotations */}
        <div className="border-t border-rule-subtle pt-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
              Spatial Annotations ({annotations.length})
            </span>
            <button
              type="button"
              onClick={() =>
                setAnnotations((prev) => [
                  ...prev,
                  {
                    id: `ann-${Date.now()}`,
                    label: "",
                    x: 0,
                    y: 1.2,
                    z: 0,
                    note: "",
                  },
                ])
              }
              className="inline-flex items-center gap-1 border border-rule px-2.5 py-1 font-mono text-[10px] uppercase text-ink hover:border-accent"
            >
              <Plus className="h-3 w-3" /> Add Pin
            </button>
          </div>
          <div className="space-y-2.5">
            {annotations.map((ann, idx) => (
              <div key={ann.id} className="space-y-2 border border-rule-subtle bg-ground p-3">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Label"
                    required
                    value={ann.label}
                    onChange={(e) =>
                      setAnnotations((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, label: e.target.value } : item
                        )
                      )
                    }
                    className="flex-1 border border-rule bg-elevated px-2 py-1 font-serif text-xs text-ink"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setAnnotations((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="text-accent"
                    aria-label="Remove pin"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2 font-mono text-xs">
                  <input
                    type="number"
                    step="0.1"
                    value={ann.x}
                    onChange={(e) =>
                      setAnnotations((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, x: Number(e.target.value) } : item
                        )
                      )
                    }
                    placeholder="X"
                    className="border border-rule bg-elevated px-2 py-1 text-ink"
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={ann.y}
                    onChange={(e) =>
                      setAnnotations((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, y: Number(e.target.value) } : item
                        )
                      )
                    }
                    placeholder="Y"
                    className="border border-rule bg-elevated px-2 py-1 text-ink"
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={ann.z}
                    onChange={(e) =>
                      setAnnotations((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, z: Number(e.target.value) } : item
                        )
                      )
                    }
                    placeholder="Z"
                    className="border border-rule bg-elevated px-2 py-1 text-ink"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Annotation commentary..."
                  value={ann.note}
                  onChange={(e) =>
                    setAnnotations((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, note: e.target.value } : item
                      )
                    )
                  }
                  className="w-full border border-rule bg-elevated px-2 py-1 font-serif text-xs text-ink"
                />
              </div>
            ))}
          </div>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 font-mono text-xs text-ink">
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, is_active: e.target.checked }))
            }
          />
          Active in Public 3D Chamber
        </label>

        {error && (
          <div className="border border-accent bg-surface px-3 py-2 font-serif text-sm text-accent">
            {error}
          </div>
        )}
        {feedback && (
          <div className="border border-ornament bg-surface px-3 py-2 font-serif text-sm text-ink">
            {feedback}
          </div>
        )}

        <button
          type="submit"
          disabled={isPending || uploading}
          className="w-full border border-accent bg-accent px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-accent-contrast disabled:opacity-60"
        >
          {isPending ? "Saving..." : form.id ? "Update Scene" : "Save 3D Scene"}
        </button>
      </form>

      <section className="space-y-4 xl:col-span-6">
        <h2 className="font-display text-2xl font-medium text-ink">
          Configured 3D Scenes ({initialScenes.length})
        </h2>
        {initialScenes.length === 0 ? (
          <div className="border border-rule bg-surface p-6 font-serif text-sm text-ink-muted">
            No custom scene records saved yet. The public 3D Exhibition renders the
            built-in figures and Polyhedral Armillary by default until custom scenes are
            activated here.
          </div>
        ) : (
          <div className="divide-y divide-rule border border-rule bg-ground">
            {initialScenes.map((scene) => (
              <div
                key={scene.id}
                className="flex items-start justify-between gap-4 p-5"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-xl font-medium text-ink">
                      {scene.title}
                    </h3>
                    <span className="border border-rule-subtle bg-surface px-2 py-0.5 font-mono text-[10px] uppercase text-ornament">
                      {scene.source_type}
                    </span>
                    {scene.is_active && (
                      <span className="border border-accent px-2 py-0.5 font-mono text-[10px] uppercase text-accent">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="mt-1 font-mono text-xs text-ink-muted">
                    {scene.model_storage_path || "Procedural apparatus"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => loadForEdit(scene)}
                    className="border border-rule px-3 py-1.5 font-mono text-[10px] uppercase text-ink"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      startTransition(async () => {
                        await deleteSceneModelAction(scene.id);
                        router.refresh();
                      })
                    }
                    className="border border-rule-subtle px-3 py-1.5 font-mono text-[10px] uppercase text-accent"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
