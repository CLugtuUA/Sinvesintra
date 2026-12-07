"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "tus-js-client";
import {
  deleteVisualSeriesAction,
  deleteVisualWorkAction,
  upsertVisualSeriesAction,
  upsertVisualWorkAction,
} from "@/app/admin/actions";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { getPublicStorageUrl } from "@/lib/supabase/storage";
import { toSlug } from "@/lib/utils/slug";
import { paypalDecimalToCents } from "@/lib/utils/currency";
import type {
  ContentStatus,
  Publication,
  VisualSeries,
  VisualWork,
} from "@/types/database";

interface VisualArchiveManagerProps {
  initialSeries: VisualSeries[];
  initialWorks: AdminVisualWork[];
  publications: Array<Pick<Publication, "id" | "title">>;
}

interface AdminVisualWork extends VisualWork {
  video_price_cents: number;
  video_currency: string;
}

const EMPTY_SERIES = {
  id: undefined as string | undefined,
  title: "",
  slug: "",
  description: "",
  status: "draft" as ContentStatus,
  sort_order: 0,
};

const EMPTY_WORK = {
  id: undefined as string | undefined,
  title: "",
  slug: "",
  series_id: "",
  media_type: "image" as "image" | "video",
  medium: "",
  year_label: "",
  dimensions: "",
  image_path: "",
  video_path: "",
  video_access: "free" as "free" | "paid",
  video_price: "0.00",
  video_currency: "USD",
  caption: "",
  linked_publication_id: "",
  status: "draft" as ContentStatus,
  sort_order: 0,
};

export function VisualArchiveManager({
  initialSeries,
  initialWorks,
  publications,
}: VisualArchiveManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [tab, setTab] = useState<"works" | "series">("works");
  const [seriesForm, setSeriesForm] = useState(EMPTY_SERIES);
  const [seriesSlugTouched, setSeriesSlugTouched] = useState(false);

  const [workForm, setWorkForm] = useState(EMPTY_WORK);
  const [workSlugTouched, setWorkSlugTouched] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const seriesNameById = new Map(initialSeries.map((s) => [s.id, s.title]));

  async function handlePlateUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const ext = file.name.split(".").pop() || "jpg";
      const filePath = `visual-plates/${Date.now()}-${toSlug(file.name.replace(/\.[^.]+$/, ""))}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from("public-media")
        .upload(filePath, file, { upsert: true });

      if (uploadErr) {
        setError(uploadErr.message);
      } else {
        setWorkForm((prev) => ({ ...prev, image_path: filePath }));
        setFeedback("Archival plate uploaded to public-media.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleVideoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["video/mp4", "video/webm"].includes(file.type)) {
      setError("Upload an MP4 or WebM video file.");
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setError(null);
    try {
      const supabase = createSupabaseBrowserClient();
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();
      const env = getSupabasePublicEnv();
      if (sessionError) throw new Error(sessionError.message);
      if (!session?.access_token) throw new Error("Sign in again before uploading a film.");
      if (!env.isConfigured) throw new Error("Supabase Storage is not configured.");

      const storageOrigin = new URL(env.url);
      if (storageOrigin.hostname.endsWith(".supabase.co")) {
        storageOrigin.hostname = storageOrigin.hostname.replace(
          /\.supabase\.co$/,
          ".storage.supabase.co"
        );
      }

      const extension = file.type === "video/webm" ? "webm" : "mp4";
      const fileSlug = workForm.slug || toSlug(file.name.replace(/\.[^.]+$/, ""));
      const filePath = `films/${fileSlug}-${file.lastModified}.${extension}`;
      const uploadEndpoint = `${storageOrigin.origin}/storage/v1/upload/resumable`;

      await new Promise<void>((resolve, reject) => {
        const upload = new Upload(file, {
          endpoint: uploadEndpoint,
          headers: {
            authorization: `Bearer ${session.access_token}`,
            apikey: env.anonKey,
            "x-upsert": "true",
          },
          metadata: {
            bucketName: "visual-videos",
            objectName: filePath,
            contentType: file.type,
            cacheControl: "3600",
          },
          chunkSize: 6 * 1024 * 1024,
          retryDelays: [0, 3000, 5000, 10000, 20000],
          uploadDataDuringCreation: true,
          removeFingerprintOnSuccess: true,
          onProgress: (sent, total) => {
            setUploadProgress(total > 0 ? Math.round((sent / total) * 100) : 0);
          },
          onError: reject,
          onSuccess: () => resolve(),
        });

        void upload
          .findPreviousUploads()
          .then((previousUploads) => {
            if (previousUploads.length > 0) {
              upload.resumeFromPreviousUpload(previousUploads[0]);
            }
            upload.start();
          })
          .catch(reject);
      });

      setWorkForm((previous) => ({
        ...previous,
        media_type: "video",
        video_path: filePath,
      }));
      setFeedback("Film uploaded to private visual-videos storage.");
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Film upload failed.");
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  }

  function handleSeriesSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setError(null);
    startTransition(async () => {
      const res = await upsertVisualSeriesAction(seriesForm);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setFeedback(res.message ?? "Series saved.");
      setSeriesForm(EMPTY_SERIES);
      setSeriesSlugTouched(false);
      router.refresh();
    });
  }

  function handleWorkSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setError(null);
    const videoPriceCents =
      workForm.media_type === "video" && workForm.video_access === "paid"
        ? paypalDecimalToCents(workForm.video_price)
        : 0;
    if (
      workForm.media_type === "video" &&
      workForm.video_access === "paid" &&
      (videoPriceCents === null || videoPriceCents < 1)
    ) {
      setError("Enter a valid price for a paid film.");
      return;
    }

    startTransition(async () => {
      const res = await upsertVisualWorkAction({
        ...workForm,
        series_id: workForm.series_id || null,
        image_path: workForm.image_path || null,
        video_path: workForm.video_path || null,
        video_price_cents: videoPriceCents ?? 0,
        linked_publication_id: workForm.linked_publication_id || null,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setFeedback(res.message ?? "Visual work saved.");
      setWorkForm(EMPTY_WORK);
      setWorkSlugTouched(false);
      router.refresh();
    });
  }

  return (
    <div className="space-y-8">
      {/* Mode Switch */}
      <div className="inline-flex border border-rule">
        <button
          type="button"
          onClick={() => setTab("works")}
          className={`px-4 py-2 font-mono text-[11px] uppercase tracking-wider ${
            tab === "works"
              ? "bg-accent text-accent-contrast"
              : "bg-ground text-ink-secondary hover:bg-surface"
          }`}
        >
          Visual Works ({initialWorks.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("series")}
          className={`border-l border-rule px-4 py-2 font-mono text-[11px] uppercase tracking-wider ${
            tab === "series"
              ? "bg-accent text-accent-contrast"
              : "bg-ground text-ink-secondary hover:bg-surface"
          }`}
        >
          Visual Series ({initialSeries.length})
        </button>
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

      {tab === "series" ? (
        <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
          <form
            onSubmit={handleSeriesSubmit}
            className="archival-frame space-y-4 p-6 xl:col-span-5"
          >
            <div className="flex items-center justify-between border-b border-rule-subtle pb-3">
              <h2 className="font-display text-2xl font-medium text-ink">
                {seriesForm.id ? "Edit Series" : "Create Visual Series"}
              </h2>
              {seriesForm.id && (
                <button
                  type="button"
                  onClick={() => {
                    setSeriesForm(EMPTY_SERIES);
                    setSeriesSlugTouched(false);
                  }}
                  className="font-mono text-[11px] uppercase tracking-wider text-accent hover:underline"
                >
                  New
                </button>
              )}
            </div>

            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                Series Title
              </label>
              <input
                type="text"
                required
                value={seriesForm.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setSeriesForm((prev) => ({
                    ...prev,
                    title,
                    slug: seriesSlugTouched ? prev.slug : toSlug(title),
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
                value={seriesForm.slug}
                onChange={(e) => {
                  setSeriesSlugTouched(true);
                  setSeriesForm((prev) => ({ ...prev, slug: e.target.value }));
                }}
                className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-mono text-xs text-ink"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                  Status
                </label>
                <select
                  value={seriesForm.status}
                  onChange={(e) =>
                    setSeriesForm((prev) => ({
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
                  Sort Order
                </label>
                <input
                  type="number"
                  min={0}
                  value={seriesForm.sort_order}
                  onChange={(e) =>
                    setSeriesForm((prev) => ({
                      ...prev,
                      sort_order: Number(e.target.value) || 0,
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
                value={seriesForm.description}
                onChange={(e) =>
                  setSeriesForm((prev) => ({ ...prev, description: e.target.value }))
                }
                className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-serif text-sm text-ink"
              />
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="w-full border border-accent bg-accent px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-accent-contrast disabled:opacity-60"
            >
              {isPending ? "Saving..." : seriesForm.id ? "Update Series" : "Save Series"}
            </button>
          </form>

          <section className="space-y-4 xl:col-span-7">
            {initialSeries.length === 0 ? (
              <div className="border border-rule bg-surface p-6 font-serif text-sm text-ink-muted">
                No visual series created yet.
              </div>
            ) : (
              <div className="divide-y divide-rule border border-rule bg-ground">
                {initialSeries.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-4 p-5"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-xl font-medium text-ink">
                          {item.title}
                        </h3>
                        <span className="border border-rule-subtle bg-surface px-2 py-0.5 font-mono text-[10px] uppercase text-ornament">
                          {item.status}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-xs text-ink-muted">{item.slug}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSeriesForm({
                            id: item.id,
                            title: item.title,
                            slug: item.slug,
                            description: item.description,
                            status: item.status,
                            sort_order: item.sort_order,
                          });
                          setSeriesSlugTouched(true);
                        }}
                        className="border border-rule px-3 py-1.5 font-mono text-[10px] uppercase text-ink"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          startTransition(async () => {
                            await deleteVisualSeriesAction(item.id);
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
      ) : (
        <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
          <form
            onSubmit={handleWorkSubmit}
            className="archival-frame space-y-4 p-6 xl:col-span-5"
          >
            <div className="flex items-center justify-between border-b border-rule-subtle pb-3">
              <h2 className="font-display text-2xl font-medium text-ink">
                {workForm.id ? "Edit Visual Work" : "Catalog Visual Work"}
              </h2>
              {workForm.id && (
                <button
                  type="button"
                  onClick={() => {
                    setWorkForm(EMPTY_WORK);
                    setWorkSlugTouched(false);
                  }}
                  className="font-mono text-[11px] uppercase tracking-wider text-accent hover:underline"
                >
                  New Work
                </button>
              )}
            </div>

            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                Title
              </label>
              <input
                type="text"
                required
                value={workForm.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setWorkForm((prev) => ({
                    ...prev,
                    title,
                    slug: workSlugTouched ? prev.slug : toSlug(title),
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
                value={workForm.slug}
                onChange={(e) => {
                  setWorkSlugTouched(true);
                  setWorkForm((prev) => ({ ...prev, slug: e.target.value }));
                }}
                className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-mono text-xs text-ink"
              />
            </div>

            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                Media Type
              </label>
              <select
                value={workForm.media_type}
                onChange={(e) =>
                  setWorkForm((prev) => ({
                    ...prev,
                    media_type: e.target.value as "image" | "video",
                  }))
                }
                className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-mono text-xs text-ink"
              >
                <option value="image">Image</option>
                <option value="video">Video / Short Film</option>
              </select>
            </div>

            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                Poster / Image Plate (public-media)
              </label>
              <input
                type="file"
                accept="image/*"
                disabled={uploading}
                onChange={handlePlateUpload}
                className="mt-1.5 block w-full font-mono text-xs text-ink-secondary"
              />
              <input
                type="text"
                required={workForm.media_type === "image"}
                placeholder="Poster storage path or URL (optional for video)"
                value={workForm.image_path}
                onChange={(e) =>
                  setWorkForm((prev) => ({ ...prev, image_path: e.target.value }))
                }
                className="mt-2 w-full border border-rule bg-ground px-3 py-1.5 font-mono text-xs text-ink"
              />
            </div>

            {workForm.media_type === "video" && (
              <div className="space-y-3 border border-rule-subtle bg-surface p-4">
                <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                  Film File (MP4 or WebM, private resumable upload)
                </label>
                <input
                  type="file"
                  accept="video/mp4,video/webm"
                  disabled={uploading}
                  onChange={handleVideoUpload}
                  className="block w-full font-mono text-xs text-ink-secondary"
                />
                {uploading && (
                  <div>
                    <div className="mb-1 flex justify-between font-mono text-[10px] uppercase text-ink-muted">
                      <span>Uploading film</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <progress
                      value={uploadProgress}
                      max={100}
                      className="h-2 w-full accent-accent"
                    />
                  </div>
                )}
                <p className="font-serif text-xs text-ink-muted">
                  {workForm.video_path || "No video uploaded yet. Supabase project storage limits apply."}
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                      Access
                    </label>
                    <select
                      value={workForm.video_access}
                      onChange={(e) =>
                        setWorkForm((prev) => ({
                          ...prev,
                          video_access: e.target.value as "free" | "paid",
                          video_price:
                            e.target.value === "free" ? "0.00" : prev.video_price,
                        }))
                      }
                      className="mt-1 w-full border border-rule bg-ground px-2.5 py-2 font-mono text-xs text-ink"
                    >
                      <option value="free">Free</option>
                      <option value="paid">Paid</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                      Currency
                    </label>
                    <input
                      type="text"
                      maxLength={3}
                      required
                      value={workForm.video_currency}
                      onChange={(e) =>
                        setWorkForm((prev) => ({
                          ...prev,
                          video_currency: e.target.value.toUpperCase().slice(0, 3),
                        }))
                      }
                      className="mt-1 w-full border border-rule bg-ground px-2.5 py-2 font-mono text-xs text-ink"
                    />
                  </div>
                </div>
                {workForm.video_access === "paid" && (
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                    Price
                    <input
                      type="number"
                      min="0.01"
                      max="100000"
                      step="0.01"
                      required
                      value={workForm.video_price}
                      onChange={(e) =>
                        setWorkForm((prev) => ({ ...prev, video_price: e.target.value }))
                      }
                      className="mt-1 w-full border border-rule bg-ground px-2.5 py-2 font-mono text-xs text-ink"
                    />
                  </label>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                  Series
                </label>
                <select
                  value={workForm.series_id}
                  onChange={(e) =>
                    setWorkForm((prev) => ({ ...prev, series_id: e.target.value }))
                  }
                  className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-mono text-xs text-ink"
                >
                  <option value="">Unassigned</option>
                  {initialSeries.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                  Linked Publication
                </label>
                <select
                  value={workForm.linked_publication_id}
                  onChange={(e) =>
                    setWorkForm((prev) => ({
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
            </div>

            <div className="grid grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Medium"
                value={workForm.medium}
                onChange={(e) =>
                  setWorkForm((prev) => ({ ...prev, medium: e.target.value }))
                }
                className="border border-rule bg-ground px-2.5 py-2 font-serif text-xs text-ink"
              />
              <input
                type="text"
                placeholder="Year"
                value={workForm.year_label}
                onChange={(e) =>
                  setWorkForm((prev) => ({ ...prev, year_label: e.target.value }))
                }
                className="border border-rule bg-ground px-2.5 py-2 font-mono text-xs text-ink"
              />
              <input
                type="text"
                placeholder="Dimensions"
                value={workForm.dimensions}
                onChange={(e) =>
                  setWorkForm((prev) => ({ ...prev, dimensions: e.target.value }))
                }
                className="border border-rule bg-ground px-2.5 py-2 font-mono text-xs text-ink"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <select
                value={workForm.status}
                onChange={(e) =>
                  setWorkForm((prev) => ({
                    ...prev,
                    status: e.target.value as ContentStatus,
                  }))
                }
                className="border border-rule bg-ground px-3 py-2 font-mono text-xs text-ink"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
              <input
                type="number"
                min={0}
                value={workForm.sort_order}
                onChange={(e) =>
                  setWorkForm((prev) => ({
                    ...prev,
                    sort_order: Number(e.target.value) || 0,
                  }))
                }
                className="border border-rule bg-ground px-3 py-2 font-mono text-xs text-ink"
              />
            </div>

            <textarea
              rows={3}
              placeholder="Archival caption & provenance notes..."
              value={workForm.caption}
              onChange={(e) =>
                setWorkForm((prev) => ({ ...prev, caption: e.target.value }))
              }
              className="w-full border border-rule bg-ground px-3 py-2 font-serif text-sm text-ink"
            />

            <button
              type="submit"
              disabled={isPending || uploading}
              className="w-full border border-accent bg-accent px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-accent-contrast disabled:opacity-60"
            >
              {isPending ? "Saving..." : workForm.id ? "Update Work" : "Catalog Work"}
            </button>
          </form>

          <section className="space-y-4 xl:col-span-7">
            {initialWorks.length === 0 ? (
              <div className="border border-rule bg-surface p-6 font-serif text-sm text-ink-muted">
                No visual works archived yet.
              </div>
            ) : (
              <div className="divide-y divide-rule border border-rule bg-ground">
                {initialWorks.map((work) => {
                  const url = getPublicStorageUrl("public-media", work.image_path);
                  return (
                    <div
                      key={work.id}
                      className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-4">
                        {url && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={url}
                            alt={work.title}
                            className="h-16 w-16 shrink-0 border border-rule object-cover"
                          />
                        )}
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display text-xl font-medium text-ink">
                              {work.title}
                            </h3>
                            <span className="border border-rule-subtle bg-surface px-2 py-0.5 font-mono text-[10px] uppercase text-ornament">
                              {work.media_type === "video" ? "Film" : "Image"}
                            </span>
                            <span className="border border-rule-subtle bg-surface px-2 py-0.5 font-mono text-[10px] uppercase text-ornament">
                              {work.status}
                            </span>
                          </div>
                          <p className="mt-1 font-mono text-xs text-ink-muted">
                            {work.series_id
                              ? `${seriesNameById.get(work.series_id) ?? "Series"} · `
                              : ""}
                            {[work.medium, work.year_label].filter(Boolean).join(" · ") ||
                              work.slug}
                            {work.media_type === "video" &&
                              ` · ${
                                work.video_price_cents > 0
                                  ? `${(work.video_price_cents / 100).toFixed(2)} ${work.video_currency}`
                                  : "Free"
                              }`}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setWorkForm({
                              id: work.id,
                              title: work.title,
                              slug: work.slug,
                              series_id: work.series_id ?? "",
                              media_type: work.media_type,
                              medium: work.medium,
                              year_label: work.year_label,
                              dimensions: work.dimensions,
                              image_path: work.image_path ?? "",
                              video_path: work.video_path ?? "",
                              video_access:
                                work.video_price_cents > 0 ? "paid" : "free",
                              video_price: (work.video_price_cents / 100).toFixed(2),
                              video_currency: work.video_currency,
                              caption: work.caption,
                              linked_publication_id: work.linked_publication_id ?? "",
                              status: work.status,
                              sort_order: work.sort_order,
                            });
                            setWorkSlugTouched(true);
                          }}
                          className="border border-rule px-3 py-1.5 font-mono text-[10px] uppercase text-ink"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            startTransition(async () => {
                              const result = await deleteVisualWorkAction(work.id);
                              if (!result.ok) {
                                setError(result.error);
                                return;
                              }
                              router.refresh();
                            })
                          }
                          className="border border-rule-subtle px-3 py-1.5 font-mono text-[10px] uppercase text-accent"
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
      )}
    </div>
  );
}
