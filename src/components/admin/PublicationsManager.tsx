"use client";

import React, { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import {
  deletePublicationAction,
  upsertPublicationAction,
} from "@/app/admin/actions";
import { renderScholarlyMarkdown } from "@/lib/editorial/markdown";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { toSlug } from "@/lib/utils/slug";
import type {
  BibliographyEntry,
  Category,
  Collection,
  ContentStatus,
  FootnoteEntry,
  Publication,
  PublicationAccessLevel,
  PublicationType,
} from "@/types/database";

export interface AdminPublicationRow extends Publication {
  category_ids: string[];
  collection_ids: string[];
}

interface PublicationsManagerProps {
  initialPublications: AdminPublicationRow[];
  types: PublicationType[];
  categories: Category[];
  collections: Collection[];
}

const EMPTY_FORM = {
  id: undefined as string | undefined,
  title: "",
  slug: "",
  subtitle: "",
  abstract: "",
  content_markdown: "",
  publication_type_id: "",
  cover_image_path: "",
  status: "draft" as ContentStatus,
  access_level: "free" as PublicationAccessLevel,
  featured: false,
  custom_fields: {} as Record<string, string>,
  footnotes: [] as FootnoteEntry[],
  bibliography: [] as BibliographyEntry[],
  category_ids: [] as string[],
  collection_ids: [] as string[],
};

export function PublicationsManager({
  initialPublications,
  types,
  categories,
  collections,
}: PublicationsManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [form, setForm] = useState(EMPTY_FORM);
  const [slugTouched, setSlugTouched] = useState(false);
  const [editorMode, setEditorMode] = useState<"write" | "preview">("write");
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedType = useMemo(
    () => types.find((t) => t.id === form.publication_type_id) ?? null,
    [types, form.publication_type_id]
  );

  const previewRendered = useMemo(() => {
    if (editorMode !== "preview") return null;
    return renderScholarlyMarkdown(form.content_markdown);
  }, [editorMode, form.content_markdown]);

  function resetForm() {
    setForm(EMPTY_FORM);
    setSlugTouched(false);
    setEditorMode("write");
  }

  function loadForEdit(pub: AdminPublicationRow) {
    const normalizedCustom: Record<string, string> = {};
    Object.entries(pub.custom_fields ?? {}).forEach(([k, v]) => {
      normalizedCustom[k] = v === null || v === undefined ? "" : String(v);
    });

    setForm({
      id: pub.id,
      title: pub.title,
      slug: pub.slug,
      subtitle: pub.subtitle,
      abstract: pub.abstract,
      content_markdown: pub.content_markdown,
      publication_type_id: pub.publication_type_id ?? "",
      cover_image_path: pub.cover_image_path ?? "",
      status: pub.status,
      access_level: pub.access_level,
      featured: pub.featured,
      custom_fields: normalizedCustom,
      footnotes: pub.footnotes ?? [],
      bibliography: pub.bibliography ?? [],
      category_ids: pub.category_ids,
      collection_ids: pub.collection_ids,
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
      const filePath = `publications/${Date.now()}-${toSlug(file.name.replace(/\.[^.]+$/, ""))}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from("public-media")
        .upload(filePath, file, { upsert: true });

      if (uploadErr) {
        setError(uploadErr.message);
      } else {
        setForm((prev) => ({ ...prev, cover_image_path: filePath }));
        setFeedback("Cover image uploaded.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  function toggleSelection(listKey: "category_ids" | "collection_ids", id: string) {
    setForm((prev) => {
      const exists = prev[listKey].includes(id);
      return {
        ...prev,
        [listKey]: exists
          ? prev[listKey].filter((item) => item !== id)
          : [...prev[listKey], id],
      };
    });
  }

  function addFootnote() {
    const nextNum = form.footnotes.length + 1;
    setForm((prev) => ({
      ...prev,
      footnotes: [
        ...prev.footnotes,
        { id: `fn-${Date.now()}-${nextNum}`, marker: String(nextNum), text: "" },
      ],
    }));
  }

  function addBibliography() {
    setForm((prev) => ({
      ...prev,
      bibliography: [
        ...prev.bibliography,
        { id: `bib-${Date.now()}`, citation: "", url: "" },
      ],
    }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setError(null);

    startTransition(async () => {
      const res = await upsertPublicationAction({
        ...form,
        publication_type_id: form.publication_type_id || null,
        cover_image_path: form.cover_image_path || null,
      });

      if (!res.ok) {
        setError(res.error);
        return;
      }

      setFeedback(res.message ?? "Publication saved.");
      resetForm();
      router.refresh();
    });
  }

  function handleDelete(id: string) {
    setFeedback(null);
    setError(null);
    startTransition(async () => {
      const res = await deletePublicationAction(id);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (form.id === id) resetForm();
      setFeedback(res.message ?? "Publication removed.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-12">
      {/* Authoring Form */}
      <form onSubmit={handleSubmit} className="archival-frame space-y-6 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-rule-subtle pb-4">
          <h2 className="font-display text-2xl font-medium text-ink">
            {form.id ? "Edit Publication" : "Compose New Publication"}
          </h2>
          {form.id && (
            <button
              type="button"
              onClick={resetForm}
              className="font-mono text-[11px] uppercase tracking-wider text-accent hover:underline"
            >
              Reset / New Work
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
              Title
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
              className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-serif text-base text-ink focus:border-accent focus:outline-none"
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
              className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-mono text-xs text-ink focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
            Subtitle
          </label>
          <input
            type="text"
            value={form.subtitle}
            onChange={(e) => setForm((prev) => ({ ...prev, subtitle: e.target.value }))}
            className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-serif text-sm text-ink focus:border-accent focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
              Publication Type
            </label>
            <select
              value={form.publication_type_id}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, publication_type_id: e.target.value }))
              }
              className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-mono text-xs text-ink focus:border-accent focus:outline-none"
            >
              <option value="">Unassigned (Default Essay)</option>
              {types.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.layout_template})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
              Status
            </label>
            <select
              value={form.status}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, status: e.target.value as ContentStatus }))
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
              Access Level
            </label>
            <select
              value={form.access_level}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  access_level: e.target.value as PublicationAccessLevel,
                }))
              }
              className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-mono text-xs text-ink focus:border-accent focus:outline-none"
            >
              <option value="free">Free / Open Archive</option>
              <option value="account">Reader Account Required</option>
              <option value="paid">Paid Bookstore Entitlement</option>
            </select>
          </div>
        </div>

        {/* Dynamic Custom Fields from Selected Publication Type */}
        {selectedType && (selectedType.field_schema ?? []).length > 0 && (
          <div className="border border-rule-subtle bg-surface p-4">
            <p className="mb-3 font-mono text-[11px] uppercase tracking-wider text-ornament">
              Custom Metadata · {selectedType.name}
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {selectedType.field_schema.map((field) => {
                const value = form.custom_fields[field.key] ?? "";
                const updateCustom = (val: string) =>
                  setForm((prev) => ({
                    ...prev,
                    custom_fields: { ...prev.custom_fields, [field.key]: val },
                  }));
                return (
                  <div key={field.key}>
                    <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                      {field.label}
                      {field.required ? " *" : ""}
                    </label>
                    {field.type === "textarea" ? (
                      <textarea
                        rows={2}
                        required={field.required}
                        value={value}
                        onChange={(e) => updateCustom(e.target.value)}
                        className="mt-1 w-full border border-rule bg-ground px-2.5 py-1.5 font-serif text-sm text-ink"
                      />
                    ) : field.type === "select" ? (
                      <select
                        required={field.required}
                        value={value}
                        onChange={(e) => updateCustom(e.target.value)}
                        className="mt-1 w-full border border-rule bg-ground px-2.5 py-1.5 font-mono text-xs text-ink"
                      >
                        <option value="">Select...</option>
                        {(field.options ?? []).map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
                        required={field.required}
                        value={value}
                        onChange={(e) => updateCustom(e.target.value)}
                        className="mt-1 w-full border border-rule bg-ground px-2.5 py-1.5 font-serif text-sm text-ink"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Categories & Collections */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="border border-rule-subtle bg-ground p-4">
            <p className="mb-2.5 font-mono text-[11px] uppercase tracking-wider text-ink-muted">
              Categories
            </p>
            {categories.length === 0 ? (
              <p className="font-serif text-xs text-ink-muted">
                No categories defined yet.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => {
                  const checked = form.category_ids.includes(cat.id);
                  return (
                    <label
                      key={cat.id}
                      className={`inline-flex cursor-pointer items-center gap-1.5 border px-2.5 py-1 font-mono text-[11px] ${
                        checked
                          ? "border-accent bg-surface text-accent"
                          : "border-rule-subtle text-ink-secondary"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSelection("category_ids", cat.id)}
                      />
                      {cat.name}
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <div className="border border-rule-subtle bg-ground p-4">
            <p className="mb-2.5 font-mono text-[11px] uppercase tracking-wider text-ink-muted">
              Collections
            </p>
            {collections.length === 0 ? (
              <p className="font-serif text-xs text-ink-muted">
                No collections created yet.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {collections.map((col) => {
                  const checked = form.collection_ids.includes(col.id);
                  return (
                    <label
                      key={col.id}
                      className={`inline-flex cursor-pointer items-center gap-1.5 border px-2.5 py-1 font-mono text-[11px] ${
                        checked
                          ? "border-accent bg-surface text-accent"
                          : "border-rule-subtle text-ink-secondary"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSelection("collection_ids", col.id)}
                      />
                      {col.title}
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                {form.cover_image_path}
              </p>
            )}
          </div>

          <div className="flex items-end pb-1">
            <label className="inline-flex cursor-pointer items-center gap-2 border border-rule-subtle bg-ground px-3.5 py-2 font-mono text-xs text-ink">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, featured: e.target.checked }))
                }
              />
              Feature on Homepage Folio
            </label>
          </div>
        </div>

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
            Abstract / Editorial Précis
          </label>
          <textarea
            rows={3}
            value={form.abstract}
            onChange={(e) => setForm((prev) => ({ ...prev, abstract: e.target.value }))}
            className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-serif text-sm text-ink focus:border-accent focus:outline-none"
          />
        </div>

        {/* Markdown Manuscript Editor */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
              Manuscript (Markdown · cite footnotes with [^1])
            </label>
            <div className="inline-flex border border-rule">
              <button
                type="button"
                onClick={() => setEditorMode("write")}
                className={`px-3 py-1 font-mono text-[10px] uppercase tracking-wider ${
                  editorMode === "write"
                    ? "bg-accent text-accent-contrast"
                    : "bg-ground text-ink-secondary"
                }`}
              >
                Write
              </button>
              <button
                type="button"
                onClick={() => setEditorMode("preview")}
                className={`border-l border-rule px-3 py-1 font-mono text-[10px] uppercase tracking-wider ${
                  editorMode === "preview"
                    ? "bg-accent text-accent-contrast"
                    : "bg-ground text-ink-secondary"
                }`}
              >
                Preview
              </button>
            </div>
          </div>

          {editorMode === "write" ? (
            <textarea
              rows={14}
              value={form.content_markdown}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, content_markdown: e.target.value }))
              }
              className="w-full border border-rule bg-ground p-4 font-mono text-xs leading-relaxed text-ink focus:border-accent focus:outline-none"
            />
          ) : (
            <div className="min-h-[18rem] border border-rule bg-ground p-6">
              {previewRendered?.nodes.length ? (
                previewRendered.nodes
              ) : (
                <p className="font-serif text-sm italic text-ink-muted">
                  Nothing composed yet.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Footnotes & Bibliography */}
        <div className="grid grid-cols-1 gap-6 border-t border-rule-subtle pt-5 md:grid-cols-2">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                Footnotes ({form.footnotes.length})
              </span>
              <button
                type="button"
                onClick={addFootnote}
                className="inline-flex items-center gap-1 border border-rule px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-ink hover:border-accent"
              >
                <Plus className="h-3 w-3" /> Add Footnote
              </button>
            </div>
            <div className="space-y-2.5">
              {form.footnotes.map((fn, idx) => (
                <div key={fn.id} className="space-y-2 border border-rule-subtle bg-ground p-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="1"
                      value={fn.marker}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          footnotes: prev.footnotes.map((item, i) =>
                            i === idx ? { ...item, marker: e.target.value } : item
                          ),
                        }))
                      }
                      className="w-16 border border-rule bg-elevated px-2 py-1 font-mono text-xs text-ink"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          footnotes: prev.footnotes.filter((_, i) => i !== idx),
                        }))
                      }
                      className="ml-auto text-accent hover:opacity-75"
                      aria-label="Remove footnote"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Footnote annotation..."
                    value={fn.text}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        footnotes: prev.footnotes.map((item, i) =>
                          i === idx ? { ...item, text: e.target.value } : item
                        ),
                      }))
                    }
                    className="w-full border border-rule bg-elevated px-2.5 py-1.5 font-serif text-xs text-ink"
                  />
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                Bibliography ({form.bibliography.length})
              </span>
              <button
                type="button"
                onClick={addBibliography}
                className="inline-flex items-center gap-1 border border-rule px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-ink hover:border-accent"
              >
                <Plus className="h-3 w-3" /> Add Reference
              </button>
            </div>
            <div className="space-y-2.5">
              {form.bibliography.map((bib, idx) => (
                <div key={bib.id} className="space-y-2 border border-rule-subtle bg-ground p-3">
                  <div className="flex items-start gap-2">
                    <textarea
                      rows={2}
                      placeholder="Citation entry..."
                      value={bib.citation}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          bibliography: prev.bibliography.map((item, i) =>
                            i === idx ? { ...item, citation: e.target.value } : item
                          ),
                        }))
                      }
                      className="w-full border border-rule bg-elevated px-2.5 py-1.5 font-serif text-xs text-ink"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          bibliography: prev.bibliography.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-accent hover:opacity-75"
                      aria-label="Remove reference"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <input
                    type="url"
                    placeholder="Optional source URL (https://...)"
                    value={bib.url ?? ""}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        bibliography: prev.bibliography.map((item, i) =>
                          i === idx ? { ...item, url: e.target.value } : item
                        ),
                      }))
                    }
                    className="w-full border border-rule bg-elevated px-2.5 py-1 font-mono text-xs text-ink"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {error && (
          <div className="border border-accent bg-surface px-4 py-3 font-serif text-sm text-accent">
            {error}
          </div>
        )}
        {feedback && (
          <div className="border border-ornament bg-surface px-4 py-3 font-serif text-sm text-ink">
            {feedback}
          </div>
        )}

        <button
          type="submit"
          disabled={isPending || uploading}
          className="border border-accent bg-accent px-6 py-3 font-mono text-[11px] uppercase tracking-[0.18em] text-accent-contrast transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {isPending
            ? "Saving Manuscript..."
            : form.id
              ? "Update Publication"
              : "Save Publication"}
        </button>
      </form>

      {/* Existing Publications Ledger */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-medium text-ink">
          Cataloged Works ({initialPublications.length})
        </h2>

        {initialPublications.length === 0 ? (
          <div className="border border-rule bg-surface p-6 font-serif text-sm text-ink-muted">
            No publications authored yet.
          </div>
        ) : (
          <div className="divide-y divide-rule border border-rule bg-ground">
            {initialPublications.map((pub) => (
              <div
                key={pub.id}
                className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-xl font-medium text-ink">
                      {pub.title}
                    </h3>
                    <span className="border border-rule-subtle bg-surface px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-ornament">
                      {pub.status}
                    </span>
                    <span className="border border-rule-subtle px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                      {pub.access_level}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-xs text-ink-muted">
                    /publications/{pub.slug} · {pub.reading_time_minutes} min read
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {pub.status === "published" && (
                    <Link
                      href={`/publications/${pub.slug}`}
                      className="border border-rule-subtle px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-ink-secondary hover:border-rule hover:text-ink"
                    >
                      View
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => loadForEdit(pub)}
                    className="border border-rule px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-ink hover:border-accent"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleDelete(pub.id)}
                    className="border border-rule-subtle px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-accent hover:border-accent"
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
