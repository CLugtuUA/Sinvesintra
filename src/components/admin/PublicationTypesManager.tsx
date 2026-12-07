"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import {
  deletePublicationTypeAction,
  upsertPublicationTypeAction,
} from "@/app/admin/actions";
import { toSlug } from "@/lib/utils/slug";
import type {
  CustomFieldDefinition,
  LayoutTemplate,
  PublicationType,
} from "@/types/database";

interface PublicationTypesManagerProps {
  initialTypes: PublicationType[];
}

interface DraftField {
  key: string;
  label: string;
  type: CustomFieldDefinition["type"];
  required: boolean;
  optionsText: string;
}

const EMPTY_FORM = {
  id: undefined as string | undefined,
  name: "",
  slug: "",
  description: "",
  layout_template: "essay" as LayoutTemplate,
  sort_order: 0,
};

export function PublicationTypesManager({
  initialTypes,
}: PublicationTypesManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [form, setForm] = useState(EMPTY_FORM);
  const [slugTouched, setSlugTouched] = useState(false);
  const [fields, setFields] = useState<DraftField[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function resetForm() {
    setForm(EMPTY_FORM);
    setSlugTouched(false);
    setFields([]);
  }

  function loadForEdit(item: PublicationType) {
    setForm({
      id: item.id,
      name: item.name,
      slug: item.slug,
      description: item.description,
      layout_template: item.layout_template,
      sort_order: item.sort_order,
    });
    setSlugTouched(true);
    setFields(
      (item.field_schema ?? []).map((f) => ({
        key: f.key,
        label: f.label,
        type: f.type,
        required: Boolean(f.required),
        optionsText: (f.options ?? []).join(", "),
      }))
    );
    setFeedback(null);
    setError(null);
  }

  function addCustomField() {
    setFields((prev) => [
      ...prev,
      {
        key: `field_${prev.length + 1}`,
        label: "",
        type: "text",
        required: false,
        optionsText: "",
      },
    ]);
  }

  function updateField(index: number, patch: Partial<DraftField>) {
    setFields((prev) =>
      prev.map((f, idx) => (idx === index ? { ...f, ...patch } : f))
    );
  }

  function removeField(index: number) {
    setFields((prev) => prev.filter((_, idx) => idx !== index));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setError(null);

    const normalizedSchema: CustomFieldDefinition[] = fields.map((f) => ({
      key: f.key.trim().toLowerCase().replace(/[^a-z0-9_]+/g, "_"),
      label: f.label.trim(),
      type: f.type,
      required: f.required,
      options:
        f.type === "select"
          ? f.optionsText
              .split(",")
              .map((o) => o.trim())
              .filter(Boolean)
          : undefined,
    }));

    startTransition(async () => {
      const res = await upsertPublicationTypeAction({
        ...form,
        field_schema: normalizedSchema,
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
      const res = await deletePublicationTypeAction(id);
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
      {/* Editor Form */}
      <form
        onSubmit={handleSubmit}
        className="archival-frame space-y-5 p-6 xl:col-span-6"
      >
        <div className="flex items-center justify-between border-b border-rule-subtle pb-3">
          <h2 className="font-display text-2xl font-medium text-ink">
            {form.id ? "Edit Publication Type" : "Define Publication Type"}
          </h2>
          {form.id && (
            <button
              type="button"
              onClick={resetForm}
              className="font-mono text-[11px] uppercase tracking-wider text-accent hover:underline"
            >
              New Type
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
              Type Name
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => {
                const name = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  name,
                  slug: slugTouched ? prev.slug : toSlug(name),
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
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
              Reader Layout Template
            </label>
            <select
              value={form.layout_template}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  layout_template: e.target.value as LayoutTemplate,
                }))
              }
              className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-mono text-xs text-ink focus:border-accent focus:outline-none"
            >
              <option value="essay">Essay (Single-Column + Marginalia)</option>
              <option value="monograph">Monograph (Chaptered + TOC)</option>
              <option value="folio">Folio (Archival Plate + Commentary)</option>
              <option value="notes">Notes (Compact Fragment Ledger)</option>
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
            Description
          </label>
          <textarea
            rows={2}
            value={form.description}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, description: e.target.value }))
            }
            className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-serif text-sm text-ink focus:border-accent focus:outline-none"
          />
        </div>

        {/* Custom Metadata Schema Builder */}
        <div className="border-t border-rule-subtle pt-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                Custom Metadata Schema
              </p>
              <p className="font-serif text-xs text-ink-muted">
                Define additional archival fields rendered on publications of this type.
              </p>
            </div>
            <button
              type="button"
              onClick={addCustomField}
              className="inline-flex items-center gap-1 border border-rule bg-surface px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-ink hover:border-accent"
            >
              <Plus className="h-3 w-3" />
              Add Field
            </button>
          </div>

          <div className="space-y-3">
            {fields.length === 0 && (
              <p className="border border-rule-subtle bg-ground px-3 py-2.5 font-serif text-xs text-ink-muted">
                No custom metadata fields configured yet.
              </p>
            )}

            {fields.map((field, idx) => (
              <div
                key={idx}
                className="space-y-2.5 border border-rule-subtle bg-ground p-3"
              >
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <input
                    type="text"
                    placeholder="Field label"
                    required
                    value={field.label}
                    onChange={(e) => updateField(idx, { label: e.target.value })}
                    className="border border-rule bg-elevated px-2.5 py-1.5 font-serif text-xs text-ink"
                  />
                  <input
                    type="text"
                    placeholder="field_key"
                    required
                    value={field.key}
                    onChange={(e) => updateField(idx, { key: e.target.value })}
                    className="border border-rule bg-elevated px-2.5 py-1.5 font-mono text-xs text-ink"
                  />
                  <select
                    value={field.type}
                    onChange={(e) =>
                      updateField(idx, {
                        type: e.target.value as CustomFieldDefinition["type"],
                      })
                    }
                    className="border border-rule bg-elevated px-2 py-1.5 font-mono text-xs text-ink"
                  >
                    <option value="text">Text</option>
                    <option value="textarea">Long Text</option>
                    <option value="number">Number</option>
                    <option value="date">Date</option>
                    <option value="select">Select Options</option>
                  </select>
                </div>

                {field.type === "select" && (
                  <input
                    type="text"
                    placeholder="Comma-separated options"
                    value={field.optionsText}
                    onChange={(e) => updateField(idx, { optionsText: e.target.value })}
                    className="w-full border border-rule bg-elevated px-2.5 py-1.5 font-mono text-xs text-ink"
                  />
                )}

                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 font-mono text-[11px] text-ink-secondary">
                    <input
                      type="checkbox"
                      checked={field.required}
                      onChange={(e) =>
                        updateField(idx, { required: e.target.checked })
                      }
                    />
                    Required field
                  </label>

                  <button
                    type="button"
                    onClick={() => removeField(idx)}
                    className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-accent hover:underline"
                  >
                    <Trash2 className="h-3 w-3" />
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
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
          disabled={isPending}
          className="w-full border border-accent bg-accent px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-accent-contrast transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {isPending
            ? "Saving..."
            : form.id
              ? "Update Publication Type"
              : "Create Publication Type"}
        </button>
      </form>

      {/* Catalog List */}
      <section className="space-y-4 xl:col-span-6">
        <h2 className="font-display text-2xl font-medium text-ink">
          Defined Types ({initialTypes.length})
        </h2>

        {initialTypes.length === 0 ? (
          <div className="border border-rule bg-surface p-6 font-serif text-sm text-ink-muted">
            No custom publication types defined yet. Create one using the form to begin
            structuring works.
          </div>
        ) : (
          <div className="divide-y divide-rule border border-rule bg-ground">
            {initialTypes.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-start"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-xl font-medium text-ink">
                      {item.name}
                    </h3>
                    <span className="border border-rule-subtle bg-surface px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-ornament">
                      {item.layout_template}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-xs text-ink-muted">
                    /types/{item.slug} · {(item.field_schema ?? []).length} custom fields
                  </p>
                  {item.description && (
                    <p className="mt-2 font-serif text-sm text-ink-secondary">
                      {item.description}
                    </p>
                  )}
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
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
