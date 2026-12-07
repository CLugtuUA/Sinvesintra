"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpenText, List, Palette, X } from "lucide-react";
import { useAppearance } from "@/components/appearance/AppearanceProvider";
import { OrnamentRule } from "@/components/layout/OrnamentRule";
import { BookmarkButton } from "@/components/publications/BookmarkButton";
import { renderScholarlyMarkdown } from "@/lib/editorial/markdown";
import { THEME_PRESETS, type ThemeId } from "@/lib/theme/tokens";
import type { BibliographyEntry, FootnoteEntry } from "@/types/database";

interface ImmersiveReaderProps {
  publicationId: string;
  slug: string;
  title: string;
  subtitle: string;
  typeName: string | null;
  readingTimeMinutes: number;
  markdown: string;
  footnotes: FootnoteEntry[];
  bibliography: BibliographyEntry[];
  isBookmarked: boolean;
  isSignedIn: boolean;
}

const MEASURE_CLASS = {
  narrow: "max-w-xl",
  standard: "max-w-2xl",
  wide: "max-w-3xl",
} as const;

const SCALE_CLASS = {
  compact: "text-[16px]",
  standard: "text-[19px]",
  large: "text-[22px]",
} as const;

export function ImmersiveReader({
  publicationId,
  slug,
  title,
  subtitle,
  typeName,
  readingTimeMinutes,
  markdown,
  footnotes,
  bibliography,
  isBookmarked,
  isSignedIn,
}: ImmersiveReaderProps) {
  const {
    state,
    setTheme,
    setCustomizerOpen,
    setReaderMeasure,
    setReaderScale,
  } = useAppearance();

  const [progress, setProgress] = useState(0);
  const [activeFootnoteMarker, setActiveFootnoteMarker] = useState<string | null>(null);
  const [tocOpen, setTocOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setProgress(100);
        return;
      }
      setProgress(Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const rendered = useMemo(
    () =>
      renderScholarlyMarkdown(markdown, {
        onFootnoteSelect: (marker) => setActiveFootnoteMarker(marker),
      }),
    [markdown]
  );

  const selectedFootnote = useMemo(
    () => footnotes.find((f) => f.marker === activeFootnoteMarker) ?? null,
    [footnotes, activeFootnoteMarker]
  );
  const themeIds = Object.keys(THEME_PRESETS) as ThemeId[];
  const nextTheme = themeIds[(themeIds.indexOf(state.theme) + 1) % themeIds.length];

  return (
    <div className="min-h-screen bg-ground text-ink">
      {/* Minimal Immersive Reading Bar */}
      <div className="sticky top-0 z-30 border-b border-rule bg-ground/95 backdrop-blur-sm">
        <div
          className="h-[2px] bg-accent transition-[width] duration-150"
          style={{ width: `${progress}%` }}
        />
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <div className="flex items-center gap-3">
            <Link
              href={`/publications/${slug}`}
              className="inline-flex items-center gap-1.5 border border-rule px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-ink hover:border-accent hover:text-accent"
            >
              <ArrowLeft className="h-3 w-3" />
              <span>Exit Reader</span>
            </Link>
            <span className="hidden truncate font-serif text-sm italic text-ink-secondary md:inline md:max-w-xs">
              {title}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {rendered.headings.length > 0 && (
              <button
                type="button"
                onClick={() => setTocOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 border border-rule px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-ink hover:border-accent"
              >
                <List className="h-3 w-3" />
                <span>Contents</span>
              </button>
            )}

            {/* Measure Toggle */}
            <div className="hidden border border-rule sm:inline-flex" role="group" aria-label="Column measure">
              {(["narrow", "standard", "wide"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setReaderMeasure(m)}
                  className={`px-2 py-1.5 font-mono text-[10px] uppercase tracking-wider ${
                    state.readerMeasure === m
                      ? "bg-accent text-accent-contrast"
                      : "bg-ground text-ink-secondary hover:bg-surface"
                  }`}
                >
                  {m[0]}
                </button>
              ))}
            </div>

            {/* Scale Toggle */}
            <div className="hidden border border-rule sm:inline-flex" role="group" aria-label="Type scale">
              {(["compact", "standard", "large"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setReaderScale(s)}
                  className={`px-2 py-1.5 font-mono text-[10px] uppercase tracking-wider ${
                    state.readerScale === s
                      ? "bg-accent text-accent-contrast"
                      : "bg-ground text-ink-secondary hover:bg-surface"
                  }`}
                >
                  {s === "compact" ? "A-" : s === "standard" ? "A" : "A+"}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setTheme(nextTheme)}
              aria-label={`Switch to ${THEME_PRESETS[nextTheme].label} theme`}
              className="border border-rule px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-ink hover:border-accent"
            >
              {THEME_PRESETS[state.theme].label}
            </button>

            <button
              type="button"
              onClick={() => setCustomizerOpen(true)}
              aria-label="Open design preferences"
              className="inline-flex items-center gap-1 border border-rule px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-ink hover:border-accent"
            >
              <Palette className="h-3 w-3 text-ornament" />
              <span className="hidden sm:inline">Display</span>
            </button>

            {isSignedIn && (
              <BookmarkButton
                publicationId={publicationId}
                slug={slug}
                initialBookmarked={isBookmarked}
                isSignedIn={isSignedIn}
              />
            )}
          </div>
        </div>
      </div>

      {/* Table of Contents Drawer */}
      {tocOpen && rendered.headings.length > 0 && (
        <aside className="border-b border-rule bg-surface">
          <div className="mx-auto max-w-4xl px-4 py-6 sm:px-8">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ornament">
                Table of Contents
              </p>
              <button
                type="button"
                onClick={() => setTocOpen(false)}
                className="text-ink-muted hover:text-ink"
                aria-label="Close table of contents"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {rendered.headings.map((h) => (
                <li key={h.id}>
                  <a
                    href={`#${h.id}`}
                    onClick={() => setTocOpen(false)}
                    className="block font-serif text-sm text-ink-secondary hover:text-accent"
                  >
                    {h.text}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      )}

      {/* Main Immersive Manuscript */}
      <article
        className={`mx-auto px-5 py-14 sm:px-8 sm:py-20 ${MEASURE_CLASS[state.readerMeasure]}`}
      >
        <header className="text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ornament">
            {typeName ?? "Publication"} · {readingTimeMinutes} min read
          </p>
          <h1 className="mt-4 font-display text-4xl font-medium leading-[1.1] tracking-tight text-ink sm:text-5xl">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-4 font-serif text-lg italic leading-relaxed text-ink-secondary">
              {subtitle}
            </p>
          )}
          <OrnamentRule className="mx-auto mt-8 max-w-xs" />
        </header>

        <div className={`mt-10 ${SCALE_CLASS[state.readerScale]}`}>
          {rendered.nodes}
        </div>

        {/* Endnotes */}
        {footnotes.length > 0 && (
          <section className="mt-16 border-t border-rule pt-8">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.2em] text-ornament">
              Footnotes &amp; Apparatus
            </h2>
            <ol className="mt-5 space-y-3 font-serif text-sm leading-relaxed text-ink-secondary">
              {footnotes.map((fn) => (
                <li key={fn.id} id={`fn-${fn.marker}`} className="flex gap-3">
                  <span className="font-mono text-xs text-accent">[{fn.marker}]</span>
                  <span>{fn.text}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* Bibliography */}
        {bibliography.length > 0 && (
          <section className="mt-12 border-t border-rule-subtle pt-8">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.2em] text-ornament">
              Bibliography
            </h2>
            <ul className="mt-5 space-y-3 font-serif text-sm leading-relaxed text-ink-secondary">
              {bibliography.map((bib) => (
                <li key={bib.id}>
                  {bib.citation}{" "}
                  {bib.url && (
                    <a
                      href={bib.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-xs text-accent hover:underline"
                    >
                      [Source]
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        <footer className="mt-16 border-t border-rule pt-8 text-center">
          <Link
            href={`/publications/${slug}`}
            className="inline-flex items-center gap-2 border border-rule bg-surface px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-ink hover:border-accent"
          >
            <BookOpenText className="h-3.5 w-3.5 text-ornament" />
            <span>Return to Publication Folio</span>
          </Link>
        </footer>
      </article>

      {/* Interactive Footnote Floating Drawer */}
      {activeFootnoteMarker && (
        <aside
          role="dialog"
          aria-label={`Footnote ${activeFootnoteMarker}`}
          className="fixed right-4 bottom-4 left-4 z-40 mx-auto max-w-lg border border-accent bg-elevated p-5"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent">
                Footnote [{activeFootnoteMarker}]
              </p>
              <p className="mt-2 font-serif text-sm leading-relaxed text-ink">
                {selectedFootnote
                  ? selectedFootnote.text
                  : "No annotation recorded for this marker."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveFootnoteMarker(null)}
              aria-label="Close footnote"
              className="text-ink-muted hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </aside>
      )}
    </div>
  );
}
