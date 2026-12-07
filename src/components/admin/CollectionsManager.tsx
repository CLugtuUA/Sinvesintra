"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  deleteCollectionAction,
  upsertCollectionAction,
} from "@/app/admin/actions";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { getPublicStorageUrl } from "@/lib/supabase/storage";
import { toSlug } from "@/lib/utils/slug";
import type { Collection, ContentStatus } from "@/types/database";

interface CollectionsManagerProps {
  initialCollections: Collection[];
}

const EMPTY_FORM = {
  id: undefined as string | undefined,
  title: "",
  slug: "",
  subtitle: "",
  description: "",
  cover_image_path: "",
  status: "draft" as ContentStatus,
  sort_order: 0,
};

export function CollectionsManager({
  initialCollections,
}: CollectionsManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [form, setForm] = useState(EMPTY_FORM);
  const [slugTouched, setSlugTouched] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function resetForm() {
    setForm(EMPTY_FORM);
    setSlugTouched(false);
  }

  function loadForEdit(item: Collection) {
    setForm({
      id: item.id,
      title: item.title,
      slug: item.slug,
      subtitle: item.subtitle,
      description: item.description,
      cover_image_path: item.cover_image_path ?? "",
      status: item.status,
      sort_order: item.sort_order,
    });
    setSlugTouched(true);
    setFeedback(null);
    setError(null);
  }

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const ext = file.name.split(".").pop() || "jpg";
      const filePath = `collections/${Date.now()}-${toSlug(file.name.replace(/\.[^.]+$/, ""))}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from("public-media")
        .upload(filePath, file, { upsert: true });

      if (uploadErr) {
        setError(uploadErr.message);
      } else {
        setForm((prev) => ({ ...prev, cover_image_path: filePath }));
        setFeedback("Cover plate uploaded to public-media storage.");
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
      const res = await upsertCollectionAction({
        ...form,
        cover_image_path: form.cover_image_path || null,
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

  function handleDelete(id: string) {
    setFeedback(null);
    setError(null);
    startTransition(async () => {
      const res = await deleteCollectionAction(id);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (form.id === id) resetForm();
      setFeedback(res.message ?? "Removed.");
      router.refresh();
    });
  }

  return (
    <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="archival-frame space-y-4 p-6 xl:col-span-5"
      >
        <div className="flex items-center justify-between border-b border-rule-subtle pb-3">
          <h2 className="font-display text-2xl font-medium text-ink">
            {form.id ? "Edit Collection" : "Create Collection"}
          </h2>
          {form.id && (
            <button
              type="button"
              onClick={resetForm}
              className="font-mono text-[11px] uppercase tracking-wider text-accent hover:underline"
            >
              New Collection
            </button>
          )}
        </div>

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
            Collection Title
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
            className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-serif text-sm text-ink focus:border-accent focus:outline-none"
          />
        </div>

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
            URL Slug
          </label>
          <input
            type="text"
            required
            value={form.slug}
            onChange={(e) => {
              setSlugTouched(true);
              setForm((prev) => ({ ...prev, slug: e.target.value }));
            }}
            className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-mono text-xs text-ink focus:border-accent focus:outline-none"
          />
        </div>

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
            Subtitle
          </label>
          <input
            type="text"
            value={form.subtitle}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, subtitle: e.target.value }))
            }
            className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-serif text-sm text-ink focus:border-accent focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
              Publication Status
            </label>
            <select
              value={form.status}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  status: e.target.value as ContentStatus,
                }))
              }
              className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-mono text-xs text-ink focus:border-accent focus:outline-none"
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
              Sort Order
            </label>
            <input
              type="number"
              min={0}
              value={form.sort_order}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  sort_order: Number(e.target.value) || 0,
                }))
              }
              className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-mono text-xs text-ink focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
            Cover Plate (public-media)
          </label>
          <input
            type="file"
            accept="image/*"
            disabled={uploading}
            onChange={handleCoverUpload}
            className="mt-1.5 block w-full font-mono text-xs text-ink-secondary"
          />
          {form.cover_image_path && (
            <p className="mt-1 truncate font-mono text-[10px] text-ink-muted">
              Stored: {form.cover_image_path}
            </p>
          )}
        </div>

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
            Editorial Description
          </label>
          <textarea
            rows={4}
            value={form.description}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, description: e.target.value }))
            }
            className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-serif text-sm text-ink focus:border-accent focus:outline-none"
          />
        </div>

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
          className="w-full border border-accent bg-accent px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-accent-contrast transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {isPending
            ? "Saving..."
            : form.id
              ? "Update Collection"
              : "Create Collection"}
        </button>
      </form>

      <section className="space-y-4 xl:col-span-7">
        <h2 className="font-display text-2xl font-medium text-ink">
          Assembled Collections ({initialCollections.length})
        </h2>

        {initialCollections.length === 0 ? (
          <div className="border border-rule bg-surface p-6 font-serif text-sm text-ink-muted">
            No collections assembled yet.
          </div>
        ) : (
          <div className="divide-y divide-rule border border-rule bg-ground">
            {initialCollections.map((item) => {
              const coverUrl = getPublicStorageUrl("public-media", item.cover_image_path);
              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-start"
                >
                  <div className="flex gap-4">
                    {coverUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={coverUrl}
                        alt={item.title}
                        className="h-16 w-12 shrink-0 border border-rule object-cover"
                      />
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-xl font-medium text-ink">
                          {item.title}
                        </h3>
                        <span className="border border-rule-subtle bg-surface px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-ornament">
                          {item.status}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-xs text-ink-muted">
                        /collections/{item.slug}
                      </p>
                      {item.subtitle && (
                        <p className="mt-1 font-serif text-sm italic text-ink-secondary">
                          {item.subtitle}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => loadForEdit(item)}
                      className="border border-rule px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-ink hover:border-accent"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleDelete(item.id)}
                      className="border border-rule-subtle px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-accent hover:border-accent"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
