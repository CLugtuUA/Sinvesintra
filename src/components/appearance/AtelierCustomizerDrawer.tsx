"use client";

import React, { useEffect } from "react";
import { RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { useAppearance } from "@/components/appearance/AppearanceProvider";
import { contrastRatio, formatContrastGrade } from "@/lib/theme/contrast";
import {
  CUSTOMIZABLE_TOKEN_GROUPS,
  THEME_PRESETS,
  type ThemeId,
  type ThemeTokens,
} from "@/lib/theme/tokens";

export function AtelierCustomizerDrawer() {
  const {
    state,
    resolvedTokens,
    isCustomizerOpen,
    setCustomizerOpen,
    setTheme,
    setTokenOverride,
    resetOverrides,
    resetAll,
    setReaderMeasure,
    setReaderScale,
  } = useAppearance();

  useEffect(() => {
    if (!isCustomizerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setCustomizerOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isCustomizerOpen, setCustomizerOpen]);

  if (!isCustomizerOpen) return null;

  const inkGroundContrast = formatContrastGrade(
    contrastRatio(resolvedTokens.textPrimary, resolvedTokens.bgPrimary)
  );
  const accentGroundContrast = formatContrastGrade(
    contrastRatio(resolvedTokens.accentContrast, resolvedTokens.highlight)
  );

  const overrideCount = Object.keys(state.overrides).length;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Design preferences"
    >
      <button
        type="button"
        aria-label="Close design preferences"
        onClick={() => setCustomizerOpen(false)}
        className="theme-scrim fixed inset-0 transition-opacity"
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-rule bg-elevated text-ink">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-rule px-6 py-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ink-muted">
              Design Preferences
            </p>
            <h2 className="font-display text-2xl font-medium tracking-tight text-ink">
              Display &amp; Reading
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCustomizerOpen(false)}
            aria-label="Close panel"
            className="flex h-9 w-9 items-center justify-center border border-rule text-ink-secondary transition-colors hover:border-accent hover:text-ink"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">
          {/* Theme selection */}
          <section aria-labelledby="theme-heading">
            <div className="mb-3 flex items-baseline justify-between">
              <h3
                id="theme-heading"
                className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted"
              >
                I. Color Theme
              </h3>
              <span className="font-mono text-[11px] text-ink-muted">
                {overrideCount > 0 ? `${overrideCount} custom colors` : "Six palettes"}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(Object.keys(THEME_PRESETS) as ThemeId[]).map((themeId) => {
                const preset = THEME_PRESETS[themeId];
                const active = state.theme === themeId;
                return (
                  <button
                    key={themeId}
                    type="button"
                    onClick={() => setTheme(themeId)}
                    aria-pressed={active}
                    aria-label={`${preset.label} theme${active ? ", active" : ""}`}
                    className={`group flex flex-col justify-between border p-3.5 text-left transition-colors ${
                      active
                        ? "border-accent bg-surface"
                        : "border-rule-subtle bg-ground hover:border-rule"
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="font-display text-lg leading-snug font-medium text-ink">
                        {preset.label}
                      </span>
                      <span className="flex shrink-0 items-center gap-1" aria-hidden="true">
                        <span className="h-3 w-3 border border-rule" style={{ backgroundColor: preset.tokens.bgPrimary }} />
                        <span className="h-3 w-3 border border-rule" style={{ backgroundColor: preset.tokens.accent }} />
                        <span className="h-3 w-3 border border-rule" style={{ backgroundColor: preset.tokens.accentSecondary }} />
                        <span className="h-3 w-3 border border-rule" style={{ backgroundColor: preset.tokens.highlight }} />
                      </span>
                    </div>
                    {active && (
                      <span className="mb-1 font-mono text-[9px] uppercase tracking-[0.16em] text-accent">
                        Selected
                      </span>
                    )}
                    <p className="font-serif text-xs leading-relaxed text-ink-secondary">
                      {preset.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Contrast Readout */}
          <section className="border border-rule-subtle bg-surface p-3.5">
            <div className="mb-2 flex items-center gap-2">
              <SlidersHorizontal className="h-3.5 w-3.5 text-ornament" strokeWidth={1.5} />
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted">
                Contrast Checks
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 font-mono text-xs">
              <div className="border-r border-rule-subtle pr-3">
                <p className="text-[10px] uppercase text-ink-muted">Ink / Ground</p>
                <p className="mt-0.5 text-ink">
                  {inkGroundContrast.ratioLabel}{" "}
                  <span
                    className={
                      inkGroundContrast.grade === "Low" ? "text-accent" : "text-ink-secondary"
                    }
                  >
                    ({inkGroundContrast.grade})
                  </span>
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-ink-muted">Accent Pair</p>
                <p className="mt-0.5 text-ink">
                  {accentGroundContrast.ratioLabel}{" "}
                  <span
                    className={
                      accentGroundContrast.grade === "Low" ? "text-accent" : "text-ink-secondary"
                    }
                  >
                    ({accentGroundContrast.grade})
                  </span>
                </p>
              </div>
            </div>
          </section>

          {/* Independent Color System */}
          <section aria-labelledby="palette-heading" className="space-y-5">
            <div className="flex items-center justify-between">
              <h3
                id="palette-heading"
                className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted"
              >
                II. Custom Colors
              </h3>
              {overrideCount > 0 && (
                <button
                  type="button"
                  onClick={resetOverrides}
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-accent hover:underline"
                >
                  <RotateCcw className="h-3 w-3" />
                  Clear Overrides
                </button>
              )}
            </div>

            {CUSTOMIZABLE_TOKEN_GROUPS.map((group) => (
              <div key={group.id} className="border-t border-rule-subtle pt-4">
                <div className="mb-2.5">
                  <h4 className="font-display text-base font-medium text-ink">
                    {group.label}
                  </h4>
                  <p className="font-serif text-xs text-ink-muted">{group.description}</p>
                </div>

                <div className="space-y-2.5">
                  {group.fields.map((field) => {
                    const value = resolvedTokens[field.key];
                    const isOverridden = Boolean(state.overrides[field.key]);
                    return (
                      <div
                        key={field.key}
                        className="flex items-center justify-between gap-3 border border-rule-subtle bg-ground px-3 py-2"
                      >
                        <div className="min-w-0">
                          <label
                            htmlFor={`token-${field.key}`}
                            className="block font-serif text-sm text-ink"
                          >
                            {field.label}
                          </label>
                          {isOverridden && (
                            <span className="font-mono text-[10px] uppercase tracking-wider text-accent">
                              Modified
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            id={`token-${field.key}`}
                            type="color"
                            value={value}
                            onChange={(e) =>
                              setTokenOverride(field.key as keyof ThemeTokens, e.target.value)
                            }
                            aria-label={`${field.label} color picker`}
                            className="h-7 w-7 cursor-pointer border border-rule bg-transparent p-0"
                          />
                          <input
                            type="text"
                            value={value.toUpperCase()}
                            onChange={(e) => {
                              const next = e.target.value;
                              if (/^#[0-9a-fA-F]{6}$/.test(next)) {
                                setTokenOverride(field.key as keyof ThemeTokens, next);
                              }
                            }}
                            aria-label={`${field.label} hex value`}
                            className="w-20 border border-rule-subtle bg-elevated px-2 py-1 font-mono text-xs text-ink"
                            maxLength={7}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </section>

          {/* Immersive Reader Preferences */}
          <section aria-labelledby="reader-pref-heading" className="border-t border-rule-subtle pt-4">
            <h3
              id="reader-pref-heading"
              className="mb-3 font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted"
            >
              III. Reading Measure &amp; Type Scale
            </h3>

            <div className="space-y-3">
              <div>
                <p className="mb-1.5 font-serif text-xs text-ink-secondary">Column Measure</p>
                <div className="grid grid-cols-3 border border-rule">
                  {(["narrow", "standard", "wide"] as const).map((measure) => (
                    <button
                      key={measure}
                      type="button"
                      onClick={() => setReaderMeasure(measure)}
                      className={`py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors ${
                        state.readerMeasure === measure
                          ? "bg-accent text-accent-contrast"
                          : "bg-ground text-ink-secondary hover:bg-surface"
                      }`}
                    >
                      {measure}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 font-serif text-xs text-ink-secondary">Type Scale</p>
                <div className="grid grid-cols-3 border border-rule">
                  {(["compact", "standard", "large"] as const).map((scale) => (
                    <button
                      key={scale}
                      type="button"
                      onClick={() => setReaderScale(scale)}
                      className={`py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors ${
                        state.readerScale === scale
                          ? "bg-accent text-accent-contrast"
                          : "bg-ground text-ink-secondary hover:bg-surface"
                      }`}
                    >
                      {scale}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-rule bg-surface px-6 py-4">
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1.5 border border-rule px-3 py-2 font-mono text-[11px] uppercase tracking-wider text-ink-secondary transition-colors hover:border-accent hover:text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset All Defaults
          </button>
          <button
            type="button"
            onClick={() => setCustomizerOpen(false)}
            className="border border-accent bg-accent px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-accent-contrast transition-opacity hover:opacity-90"
          >
            Done
          </button>
        </div>
      </aside>
    </div>
  );
}
