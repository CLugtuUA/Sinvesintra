"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Maximize2, Play, X, ZoomIn, ZoomOut } from "lucide-react";
import { getPublicStorageUrl } from "@/lib/supabase/storage";
import { formatPriceCents } from "@/lib/utils/currency";
import type { VisualSeries, VisualWork } from "@/types/database";

export interface EnrichedVisualWork extends VisualWork {
  series_title: string | null;
  series_slug: string | null;
  linked_publication_slug: string | null;
  linked_publication_title: string | null;
  video_price_cents: number;
  video_currency: string;
}

export function VisualArchiveGallery({
  series,
  works,
  activeSeriesSlug,
}: {
  series: VisualSeries[];
  works: EnrichedVisualWork[];
  activeSeriesSlug: string;
}) {
  const [selectedWork, setSelectedWork] = useState<EnrichedVisualWork | null>(null);
  const [zoomed, setZoomed] = useState(false);

  return (
    <div>
      {series.length > 0 && (
        <div className="mb-8 flex flex-wrap gap-2 border-b border-rule-subtle pb-5">
          <Link
            href="/visual-archive"
            className={`border px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider ${
              !activeSeriesSlug
                ? "border-accent bg-accent text-accent-contrast"
                : "border-rule bg-ground text-ink-secondary hover:border-accent"
            }`}
          >
            All Works
          </Link>
          {series.map((s) => (
            <Link
              key={s.id}
              href={`/visual-archive?series=${encodeURIComponent(s.slug)}`}
              className={`border px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider ${
                activeSeriesSlug === s.slug
                  ? "border-accent bg-accent text-accent-contrast"
                  : "border-rule bg-ground text-ink-secondary hover:border-accent"
              }`}
            >
              {s.title}
            </Link>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 border-t border-l border-rule md:grid-cols-2 lg:grid-cols-3">
        {works.map((work, idx) => {
          const url = getPublicStorageUrl("public-media", work.image_path);
          return (
            <article
              key={work.id}
              className="flex flex-col justify-between border-r border-b border-rule bg-ground p-6"
            >
              <div>
                <div className="mb-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-ornament">
                  <span>
                    {work.media_type === "video" ? "Film" : "Plate"}{" "}
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  {work.year_label && <span>{work.year_label}</span>}
                </div>

                {work.media_type === "video" ? (
                  <Link
                    href={`/visual-archive/${work.slug}`}
                    className="group relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden border border-rule bg-surface"
                  >
                    {url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={url}
                        alt=""
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted">
                        Short Film
                      </span>
                    )}
                    <span className="relative flex h-12 w-12 items-center justify-center rounded-full border border-rule bg-elevated/90 text-ink">
                      <Play className="h-5 w-5" strokeWidth={1.5} />
                    </span>
                  </Link>
                ) : url ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedWork(work);
                      setZoomed(false);
                    }}
                    className="group relative block w-full overflow-hidden border border-rule bg-surface"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={work.title}
                      className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                    <span className="absolute right-2 bottom-2 flex h-7 w-7 items-center justify-center border border-rule bg-elevated/90 text-ink opacity-85">
                      <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </span>
                  </button>
                ) : null}

                <h2 className="mt-4 font-display text-2xl font-medium text-ink">
                  {work.title}
                </h2>
                {work.media_type === "video" && (
                  <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-ornament">
                    {work.video_price_cents > 0
                      ? formatPriceCents(work.video_price_cents, work.video_currency)
                      : "Free to watch"}
                  </p>
                )}
                {(work.medium || work.dimensions) && (
                  <p className="mt-1 font-mono text-[11px] text-ink-muted">
                    {[work.medium, work.dimensions].filter(Boolean).join(" · ")}
                  </p>
                )}
                {work.caption && (
                  <p className="mt-3 font-serif text-sm leading-relaxed text-ink-secondary">
                    {work.caption}
                  </p>
                )}
              </div>

              {work.linked_publication_slug && (
                <div className="mt-5 border-t border-rule-subtle pt-3">
                  <Link
                    href={`/publications/${work.linked_publication_slug}`}
                    className="font-mono text-[10px] uppercase tracking-wider text-accent hover:underline"
                  >
                    Related Text: {work.linked_publication_title ?? "Open Folio"}
                  </Link>
                </div>
              )}
              {work.media_type === "video" && (
                <Link
                  href={`/visual-archive/${work.slug}`}
                  className="mt-4 inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-accent hover:underline"
                >
                  Watch Film <Play className="h-3.5 w-3.5" />
                </Link>
              )}
            </article>
          );
        })}
      </div>

      {/* Archival Plate Inspector Lightbox */}
      {selectedWork && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedWork.title}
          className="theme-scrim fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8"
        >
          <div className="relative flex max-h-[92vh] w-full max-w-5xl flex-col border border-rule bg-elevated text-ink">
            <div className="flex items-center justify-between border-b border-rule px-5 py-3.5">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ornament">
                  {selectedWork.series_title ?? "Archival Plate"}
                </p>
                <h3 className="font-display text-xl font-medium text-ink">
                  {selectedWork.title}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setZoomed((z) => !z)}
                  className="inline-flex items-center gap-1 border border-rule px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-ink hover:border-accent"
                >
                  {zoomed ? <ZoomOut className="h-3.5 w-3.5" /> : <ZoomIn className="h-3.5 w-3.5" />}
                  <span>{zoomed ? "Fit" : "Inspect"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedWork(null)}
                  aria-label="Close inspector"
                  className="border border-rule p-1.5 text-ink hover:border-accent"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto bg-ground p-6 text-center">
              {getPublicStorageUrl("public-media", selectedWork.image_path) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={getPublicStorageUrl("public-media", selectedWork.image_path)!}
                  alt={selectedWork.title}
                  className={`mx-auto border border-rule transition-all ${
                    zoomed ? "max-w-none w-[140%]" : "max-h-[65vh] w-auto"
                  }`}
                />
              )}
            </div>

            <div className="border-t border-rule bg-surface px-5 py-4">
              <p className="font-mono text-[11px] text-ink-muted">
                {[selectedWork.medium, selectedWork.dimensions, selectedWork.year_label]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {selectedWork.caption && (
                <p className="mt-1.5 font-serif text-sm text-ink-secondary">
                  {selectedWork.caption}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
