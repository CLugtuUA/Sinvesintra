"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  deleteCategoryAction,
  upsertCategoryAction,
} from "@/app/admin/actions";
import { toSlug } from "@/lib/utils/slug";
import type { Category } from "@/types/database";

interface CategoriesManagerProps {
  initialCategories: Category[];
}

const EMPTY_FORM = {
  id: undefined as string | undefined,
  name: "",
  slug: "",
  description: "",
  parent_id: "",
  sort_order: 0,
};

export function CategoriesManager({
  initialCategories,
}: CategoriesManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [form, setForm] = useState(EMPTY_FORM);
  const [slugTouched, setSlugTouched] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const nameById = new Map(initialCategories.map((c) => [c.id, c.name]));

  function resetForm() {
    setForm(EMPTY_FORM);
    setSlugTouched(false);
  }

  function loadForEdit(cat: Category) {
    setForm({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      parent_id: cat.parent_id ?? "",
      sort_order: cat.sort_order,
    });
    setSlugTouched(true);
    setFeedback(null);
    setError(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setError(null);

    startTransition(async () => {
      const res = await upsertCategoryAction({
        ...form,
        parent_id: form.parent_id || null,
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
      const res = await deleteCategoryAction(id);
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
            {form.id ? "Edit Category" : "Create Category"}
          </h2>
          {form.id && (
            <button
              type="button"
              onClick={resetForm}
              className="font-mono text-[11px] uppercase tracking-wider text-accent hover:underline"
            >
              New Category
            </button>
          )}
        </div>

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
            Category Name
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
              Parent Discipline
            </label>
            <select
              value={form.parent_id}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, parent_id: e.target.value }))
              }
              className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-mono text-xs text-ink focus:border-accent focus:outline-none"
            >
              <option value="">None (Top-Level)</option>
              {initialCategories
                .filter((c) => c.id !== form.id)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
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
            rows={3}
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
          disabled={isPending}
          className="w-full border border-accent bg-accent px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-accent-contrast transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {isPending
            ? "Saving..."
            : form.id
              ? "Update Category"
              : "Create Category"}
        </button>
      </form>

      <section className="space-y-4 xl:col-span-7">
        <h2 className="font-display text-2xl font-medium text-ink">
          Cataloged Categories ({initialCategories.length})
        </h2>

        {initialCategories.length === 0 ? (
          <div className="border border-rule bg-surface p-6 font-serif text-sm text-ink-muted">
            No categories created yet.
          </div>
        ) : (
          <div className="divide-y divide-rule border border-rule bg-ground">
            {initialCategories.map((cat) => (
              <div
                key={cat.id}
                className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-start"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-xl font-medium text-ink">
                      {cat.name}
                    </h3>
                    {cat.parent_id && (
                      <span className="border border-rule-subtle bg-surface px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                        Under: {nameById.get(cat.parent_id) ?? "Parent"}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 font-mono text-xs text-ink-muted">
                    /categories/{cat.slug} · Order {cat.sort_order}
                  </p>
                  {cat.description && (
                    <p className="mt-2 font-serif text-sm text-ink-secondary">
                      {cat.description}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => loadForEdit(cat)}
                    className="border border-rule px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-ink hover:border-accent"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleDelete(cat.id)}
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
