"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  deleteBookstoreProductAction,
  upsertBookstoreProductAction,
} from "@/app/admin/actions";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { formatPriceCents } from "@/lib/utils/currency";
import { toSlug } from "@/lib/utils/slug";
import type {
  BookstoreProduct,
  Collection,
  ContentStatus,
  Publication,
} from "@/types/database";

interface AdminOrderRow {
  id: string;
  customer_email: string;
  paypal_order_id: string | null;
  paymongo_payment_id: string | null;
  paymongo_checkout_session_id: string | null;
  amount_total_cents: number;
  currency: string;
  status: string;
  created_at: string;
}

interface BookstoreManagerProps {
  initialProducts: BookstoreProduct[];
  initialOrders: AdminOrderRow[];
  publications: Array<Pick<Publication, "id" | "title">>;
  collections: Array<Pick<Collection, "id" | "title">>;
}

const EMPTY_FORM = {
  id: undefined as string | undefined,
  title: "",
  slug: "",
  description: "",
  priceDecimal: "0.00",
  currency: "USD",
  product_type: "ebook_pdf" as BookstoreProduct["product_type"],
  asset_storage_path: "",
  preview_image_path: "",
  linked_publication_id: "",
  linked_collection_id: "",
  status: "draft" as ContentStatus,
};

export function BookstoreManager({
  initialProducts,
  initialOrders,
  publications,
  collections,
}: BookstoreManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [form, setForm] = useState(EMPTY_FORM);
  const [slugTouched, setSlugTouched] = useState(false);
  const [uploadingAsset, setUploadingAsset] = useState(false);
  const [uploadingPreview, setUploadingPreview] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function resetForm() {
    setForm(EMPTY_FORM);
    setSlugTouched(false);
  }

  function loadForEdit(prod: BookstoreProduct) {
    setForm({
      id: prod.id,
      title: prod.title,
      slug: prod.slug,
      description: prod.description,
      priceDecimal: (prod.price_cents / 100).toFixed(2),
      currency: prod.currency,
      product_type: prod.product_type,
      asset_storage_path: prod.asset_storage_path ?? "",
      preview_image_path: prod.preview_image_path ?? "",
      linked_publication_id: prod.linked_publication_id ?? "",
      linked_collection_id: prod.linked_collection_id ?? "",
      status: prod.status,
    });
    setSlugTouched(true);
    setFeedback(null);
    setError(null);
  }

  async function handleAssetUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAsset(true);
    setError(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const ext = file.name.split(".").pop() || "pdf";
      const filePath = `editions/${Date.now()}-${toSlug(file.name.replace(/\.[^.]+$/, ""))}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from("digital-editions")
        .upload(filePath, file, { upsert: true });

      if (uploadErr) {
        setError(uploadErr.message);
      } else {
        setForm((prev) => ({ ...prev, asset_storage_path: filePath }));
        setFeedback("Digital file stored securely in private digital-editions bucket.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploadingAsset(false);
    }
  }

  async function handlePreviewUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPreview(true);
    setError(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const ext = file.name.split(".").pop() || "jpg";
      const filePath = `bookstore/${Date.now()}-${toSlug(file.name.replace(/\.[^.]+$/, ""))}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from("public-media")
        .upload(filePath, file, { upsert: true });

      if (uploadErr) {
        setError(uploadErr.message);
      } else {
        setForm((prev) => ({ ...prev, preview_image_path: filePath }));
        setFeedback("Preview cover uploaded to public-media.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploadingPreview(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setError(null);

    const parsedAmount = Number.parseFloat(form.priceDecimal);
    if (!Number.isFinite(parsedAmount) || parsedAmount < 0) {
      setError("Enter a valid non-negative price.");
      return;
    }

    startTransition(async () => {
      const res = await upsertBookstoreProductAction({
        id: form.id,
        title: form.title,
        slug: form.slug,
        description: form.description,
        price_cents: Math.round(parsedAmount * 100),
        currency: form.currency,
        product_type: form.product_type,
        asset_storage_path: form.asset_storage_path || null,
        preview_image_path: form.preview_image_path || null,
        linked_publication_id: form.linked_publication_id || null,
        linked_collection_id: form.linked_collection_id || null,
        status: form.status,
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
    <div className="space-y-12">
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
        {/* Product Editor */}
        <form
          onSubmit={handleSubmit}
          className="archival-frame space-y-4 p-6 xl:col-span-6"
        >
          <div className="flex items-center justify-between border-b border-rule-subtle pb-3">
            <h2 className="font-display text-2xl font-medium text-ink">
              {form.id ? "Edit Digital Edition" : "List Digital Edition"}
            </h2>
            {form.id && (
              <button
                type="button"
                onClick={resetForm}
                className="font-mono text-[11px] uppercase tracking-wider text-accent hover:underline"
              >
                New Edition
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                Edition Title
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                Price
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.priceDecimal}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, priceDecimal: e.target.value }))
                }
                className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-mono text-xs text-ink"
              />
            </div>

            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                Currency
              </label>
              <select
                value={form.currency}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, currency: e.target.value }))
                }
                className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-mono text-xs text-ink"
              >
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
              </select>
            </div>

            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                Format
              </label>
              <select
                value={form.product_type}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    product_type: e.target.value as BookstoreProduct["product_type"],
                  }))
                }
                className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-mono text-xs text-ink"
              >
                <option value="ebook_pdf">PDF Monograph</option>
                <option value="ebook_epub">EPUB Edition</option>
                <option value="monograph">Digital Monograph</option>
                <option value="bundle">Archive Bundle</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                Linked Publication (Optional)
              </label>
              <select
                value={form.linked_publication_id}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    linked_publication_id: e.target.value,
                  }))
                }
                className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-mono text-xs text-ink"
              >
                <option value="">None</option>
                {publications.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                Linked Collection (Optional)
              </label>
              <select
                value={form.linked_collection_id}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    linked_collection_id: e.target.value,
                  }))
                }
                className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-mono text-xs text-ink"
              >
                <option value="">None</option>
                {collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="border border-rule-subtle bg-surface p-3.5">
              <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                Deliverable File (private digital-editions)
              </label>
              <input
                type="file"
                accept=".pdf,.epub,.zip"
                disabled={uploadingAsset}
                onChange={handleAssetUpload}
                className="mt-1.5 block w-full font-mono text-xs text-ink-secondary"
              />
              {form.asset_storage_path && (
                <p className="mt-1 truncate font-mono text-[10px] text-ink-muted">
                  {form.asset_storage_path}
                </p>
              )}
            </div>

            <div className="border border-rule-subtle bg-surface p-3.5">
              <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                Cover Preview (public-media)
              </label>
              <input
                type="file"
                accept="image/*"
                disabled={uploadingPreview}
                onChange={handlePreviewUpload}
                className="mt-1.5 block w-full font-mono text-xs text-ink-secondary"
              />
              {form.preview_image_path && (
                <p className="mt-1 truncate font-mono text-[10px] text-ink-muted">
                  {form.preview_image_path}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
              Status
            </label>
            <select
              value={form.status}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  status: e.target.value as ContentStatus,
                }))
              }
              className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-mono text-xs text-ink"
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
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
            disabled={isPending || uploadingAsset || uploadingPreview}
            className="w-full border border-accent bg-accent px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-accent-contrast disabled:opacity-60"
          >
            {isPending ? "Saving..." : form.id ? "Update Edition" : "Save Edition"}
          </button>
        </form>

        {/* Listed Products */}
        <section className="space-y-4 xl:col-span-6">
          <h2 className="font-display text-2xl font-medium text-ink">
            Cataloged Editions ({initialProducts.length})
          </h2>
          {initialProducts.length === 0 ? (
            <div className="border border-rule bg-surface p-6 font-serif text-sm text-ink-muted">
              No digital bookstore editions listed yet.
            </div>
          ) : (
            <div className="divide-y divide-rule border border-rule bg-ground">
              {initialProducts.map((prod) => (
                <div
                  key={prod.id}
                  className="flex items-start justify-between gap-4 p-5"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-xl font-medium text-ink">
                        {prod.title}
                      </h3>
                      <span className="border border-rule-subtle bg-surface px-2 py-0.5 font-mono text-[10px] uppercase text-ornament">
                        {prod.status}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs text-ink-muted">
                      {formatPriceCents(prod.price_cents, prod.currency)} ·{" "}
                      {prod.product_type} · /bookstore/{prod.slug}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => loadForEdit(prod)}
                      className="border border-rule px-3 py-1.5 font-mono text-[10px] uppercase text-ink"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        startTransition(async () => {
                          await deleteBookstoreProductAction(prod.id);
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

      {/* PayPal Orders Ledger */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-medium text-ink">
          PayPal Order Ledger ({initialOrders.length})
        </h2>
        {initialOrders.length === 0 ? (
          <div className="border border-rule bg-surface p-6 font-serif text-sm text-ink-muted">
            No PayPal transactions recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto border border-rule bg-ground">
            <table className="w-full text-left font-mono text-xs">
              <thead className="border-b border-rule bg-surface text-[10px] uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Reader Email</th>
                  <th className="px-4 py-3">Payment Reference</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule-subtle">
                {initialOrders.map((ord) => (
                  <tr key={ord.id}>
                    <td className="px-4 py-3 text-ink-secondary">
                      {new Date(ord.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-ink">{ord.customer_email}</td>
                    <td className="px-4 py-3 text-ink-muted">
                      {ord.paymongo_payment_id ??
                        ord.paypal_order_id ??
                        ord.paymongo_checkout_session_id ??
                        "—"}
                    </td>
                    <td className="px-4 py-3 text-ink">
                      {formatPriceCents(ord.amount_total_cents, ord.currency)}
                    </td>
                    <td className="px-4 py-3 uppercase text-ornament">{ord.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
