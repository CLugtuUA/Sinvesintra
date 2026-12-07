"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { updateSiteSettingsAction } from "@/app/admin/actions";
import {
  DEFAULT_SITE_COPY,
  mergeSiteSections,
  mergeSiteCopy,
  type SiteSectionConfig,
  type SiteCopyConfig,
} from "@/lib/editorial/site-config";
import {
  CUSTOMIZABLE_TOKEN_GROUPS,
  THEME_PRESETS,
  type EnvironmentMode,
  type ThemeId,
  type ThemeTokens,
} from "@/lib/theme/tokens";
import type { SiteSettings } from "@/types/database";

interface SiteAppearanceManagerProps {
  initialSettings: SiteSettings | null;
}

interface CopyFieldDef {
  key: keyof SiteCopyConfig;
  label: string;
  multiline?: boolean;
}

const COPY_GROUPS: Array<{
  title: string;
  description: string;
  fields: CopyFieldDef[];
}> = [
  {
    title: "Masthead & Navigation Labels",
    description: "Top bar text, publication title, and primary navigation menu items.",
    fields: [
      { key: "top_bar_label", label: "Top Bar Label (Desktop)" },
      { key: "top_bar_mobile_label", label: "Top Bar Label (Mobile)" },
      { key: "masthead_kicker", label: "Masthead Kicker" },
      { key: "masthead_title", label: "Platform Title" },
      { key: "nav_archive", label: "Nav: Archive" },
      { key: "nav_collections", label: "Nav: Collections" },
      { key: "nav_visual_archive", label: "Nav: Visual Archive" },
      { key: "nav_experience", label: "Nav: 3D Exhibition" },
      { key: "nav_bookstore", label: "Nav: Bookstore" },
      { key: "nav_newsletter", label: "Nav: Newsletter" },
    ],
  },
  {
    title: "Homepage Prospectus & Empty State",
    description: "Opening folio heading, summary, buttons, registry box, and empty catalog notice.",
    fields: [
      { key: "prospectus_kicker", label: "Prospectus Kicker" },
      { key: "prospectus_heading", label: "Prospectus Heading", multiline: true },
      { key: "prospectus_summary", label: "Prospectus Summary", multiline: true },
      { key: "primary_cta_label", label: "Primary Button Label" },
      { key: "secondary_cta_label", label: "Secondary Button Label" },
      { key: "registry_title", label: "Registry Box Title" },
      { key: "registry_note", label: "Registry Box Note", multiline: true },
      { key: "empty_archive_code", label: "Empty Notice Code" },
      { key: "empty_archive_title", label: "Empty Notice Title" },
      { key: "empty_archive_description", label: "Empty Notice Description", multiline: true },
      { key: "divisions_kicker", label: "Divisions Section Kicker" },
      { key: "divisions_heading", label: "Divisions Section Heading" },
      { key: "divisions_subtext", label: "Divisions Section Subtext", multiline: true },
    ],
  },
  {
    title: "Divisions & Section Page Copy",
    description: "Titles and descriptions used both on homepage cards and on each section header.",
    fields: [
      { key: "div_archive_title", label: "Division I Title (Archive)" },
      { key: "div_archive_summary", label: "Division I Summary", multiline: true },
      { key: "div_collections_title", label: "Division II Title (Collections)" },
      { key: "div_collections_summary", label: "Division II Summary", multiline: true },
      { key: "div_visual_title", label: "Division III Title (Visual Archive)" },
      { key: "div_visual_summary", label: "Division III Summary", multiline: true },
      { key: "div_experience_title", label: "Division IV Title (3D Exhibition)" },
      { key: "div_experience_summary", label: "Division IV Summary", multiline: true },
      { key: "div_bookstore_title", label: "Division V Title (Bookstore)" },
      { key: "div_bookstore_summary", label: "Division V Summary", multiline: true },
      { key: "div_newsletter_title", label: "Division VI Title (Newsletter)" },
      { key: "div_newsletter_summary", label: "Division VI Summary", multiline: true },
    ],
  },
  {
    title: "Centered Homepage Sections",
    description: "Headings, introductions, labels, and calls to action on the redesigned homepage.",
    fields: [
      { key: "home_stat_publications", label: "Catalog: Publications Label" },
      { key: "home_stat_collections", label: "Catalog: Collections Label" },
      { key: "home_stat_visuals", label: "Catalog: Visual Works Label" },
      { key: "home_categories_kicker", label: "Categories Section Label" },
      { key: "home_editions_kicker", label: "Editions Kicker" },
      { key: "home_editions_heading", label: "Editions Heading" },
      { key: "home_editions_summary", label: "Editions Introduction", multiline: true },
      { key: "home_editions_empty_heading", label: "Empty Editions Heading" },
      { key: "home_editions_empty_summary", label: "Empty Editions Description", multiline: true },
      { key: "home_editions_empty_link", label: "Empty Editions Link Label" },
      { key: "home_feedback_kicker", label: "Feedback Kicker" },
      { key: "home_feedback_heading", label: "Feedback Heading" },
      { key: "home_feedback_summary", label: "Feedback Introduction", multiline: true },
      { key: "home_recent_kicker", label: "Recent Publications Kicker" },
      { key: "home_recent_heading", label: "Recent Publications Heading" },
      { key: "home_recent_link", label: "Recent Publications Link Label" },
      { key: "home_division_action", label: "Division Card Action Label" },
    ],
  },
  {
    title: "Reader Support & Donations",
    description:
      "Homepage support section, donation form labels, payment messages, and donor information.",
    fields: [
      { key: "home_support_kicker", label: "Support Section Kicker" },
      { key: "home_support_heading", label: "Support Section Heading" },
      { key: "home_support_summary", label: "Support Section Introduction", multiline: true },
      { key: "donation_gateway_pending_heading", label: "PayPal Not Configured Heading" },
      { key: "donation_gateway_pending_summary", label: "PayPal Not Configured Message", multiline: true },
      { key: "donation_amount_label", label: "Amount Field Label" },
      { key: "donation_amount_placeholder", label: "Amount Field Placeholder" },
      { key: "donation_amount_help", label: "Amount Field Help" },
      { key: "donation_frequency_label", label: "Frequency Field Label" },
      { key: "donation_one_time_label", label: "One-Time Option Label" },
      { key: "donation_monthly_label", label: "Monthly Option Label" },
      { key: "donation_monthly_unavailable", label: "Monthly Unavailable Message", multiline: true },
      { key: "donation_monthly_terms", label: "Monthly Terms", multiline: true },
      { key: "donation_one_time_amount_label", label: "One-Time Amount Caption" },
      { key: "donation_monthly_amount_label", label: "Monthly Amount Caption" },
      { key: "donation_invalid_amount", label: "Invalid Amount Message" },
      { key: "donation_one_time_success", label: "One-Time Success Message" },
      { key: "donation_monthly_success", label: "Monthly Success Message", multiline: true },
      { key: "donation_missing_subscription", label: "Missing Subscription Message" },
      { key: "donation_missing_order", label: "Missing Order Message" },
      { key: "donation_capture_failed", label: "Payment Confirmation Error" },
      { key: "donation_checkout_error", label: "PayPal Checkout Error" },
      { key: "donation_disclaimer", label: "Donation Disclaimer", multiline: true },
    ],
  },
  {
    title: "Colophon Footer",
    description: "Footer colophon title, editorial statement, and bottom metadata notes.",
    fields: [
      { key: "colophon_kicker", label: "Colophon Kicker" },
      { key: "colophon_title", label: "Colophon Title" },
      { key: "colophon_description", label: "Colophon Description", multiline: true },
      { key: "colophon_footnote_left", label: "Footer Bottom Left" },
      { key: "colophon_footnote_right", label: "Footer Bottom Right" },
      { key: "footer_support_label", label: "Footer Support Link Label" },
    ],
  },
];

export function SiteAppearanceManager({
  initialSettings,
}: SiteAppearanceManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [tab, setTab] = useState<"texts" | "atmosphere">("texts");
  const defaultEnv: EnvironmentMode = initialSettings?.default_environment ?? "academic";
  const [defaultTheme, setDefaultTheme] = useState<ThemeId>(
    initialSettings?.default_theme ?? "visceral"
  );
  const [tokenOverrides, setTokenOverrides] = useState<Record<string, string>>(
    initialSettings?.default_tokens ?? {}
  );
  const [copyState, setCopyState] = useState<SiteCopyConfig>(() =>
    mergeSiteCopy(initialSettings?.homepage_config)
  );
  const [sectionState, setSectionState] = useState<SiteSectionConfig>(() =>
    mergeSiteSections(initialSettings?.homepage_config)
  );

  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const baseTokens = THEME_PRESETS[defaultTheme].tokens;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setError(null);

    startTransition(async () => {
      const res = await updateSiteSettingsAction({
        default_environment: defaultEnv,
        default_theme: defaultTheme,
        default_tokens: tokenOverrides,
        homepage_config: {
          ...copyState,
          show_home_support_section: String(sectionState.showSupportSection),
          show_footer_support_link: String(sectionState.showSupportFooterLink),
        },
      });

      if (!res.ok) {
        setError(res.error);
        return;
      }

      setFeedback(res.message ?? "Saved.");
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Top Switcher + Quick Categories Link */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex border border-rule">
          <button
            type="button"
            onClick={() => setTab("texts")}
            className={`px-4 py-2 font-mono text-[11px] uppercase tracking-wider ${
              tab === "texts"
                ? "bg-accent text-accent-contrast"
                : "bg-ground text-ink-secondary hover:bg-surface"
            }`}
          >
            All Site Texts &amp; Elements
          </button>
          <button
            type="button"
            onClick={() => setTab("atmosphere")}
            className={`border-l border-rule px-4 py-2 font-mono text-[11px] uppercase tracking-wider ${
              tab === "atmosphere"
                ? "bg-accent text-accent-contrast"
                : "bg-ground text-ink-secondary hover:bg-surface"
            }`}
          >
            Default Palette &amp; Color Tokens
          </button>
        </div>

        <Link
          href="/admin/categories"
          className="border border-rule bg-surface px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-ink hover:border-accent"
        >
          Edit Categories
        </Link>
      </div>

      {tab === "texts" ? (
        <div className="space-y-8">
          <section className="archival-frame space-y-4 p-6">
            <div className="border-b border-rule-subtle pb-3">
              <h2 className="font-display text-2xl font-medium text-ink">
                Homepage Sections
              </h2>
              <p className="mt-1 font-serif text-sm text-ink-secondary">
                Hide or show the reader support section and its footer shortcut.
              </p>
            </div>
            <label className="flex items-center gap-3 font-serif text-sm text-ink">
              <input
                type="checkbox"
                checked={sectionState.showSupportSection}
                onChange={(event) =>
                  setSectionState((previous) => ({
                    ...previous,
                    showSupportSection: event.target.checked,
                  }))
                }
              />
              Show the reader support and donation section on the homepage
            </label>
            <label className="flex items-center gap-3 font-serif text-sm text-ink">
              <input
                type="checkbox"
                checked={sectionState.showSupportFooterLink}
                disabled={!sectionState.showSupportSection}
                onChange={(event) =>
                  setSectionState((previous) => ({
                    ...previous,
                    showSupportFooterLink: event.target.checked,
                  }))
                }
              />
              Show a shortcut to the support section in the footer
            </label>
          </section>

          {COPY_GROUPS.map((group) => (
            <section key={group.title} className="archival-frame space-y-4 p-6">
              <div className="border-b border-rule-subtle pb-3">
                <h2 className="font-display text-2xl font-medium text-ink">
                  {group.title}
                </h2>
                <p className="mt-1 font-serif text-sm text-ink-secondary">
                  {group.description}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {group.fields.map((field) => (
                  <div
                    key={field.key}
                    className={field.multiline ? "md:col-span-2" : ""}
                  >
                    <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                      {field.label}
                    </label>
                    {field.multiline ? (
                      <textarea
                        rows={2}
                        value={copyState[field.key]}
                        onChange={(e) =>
                          setCopyState((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                        className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-serif text-sm text-ink focus:border-accent focus:outline-none"
                      />
                    ) : (
                      <input
                        type="text"
                        value={copyState[field.key]}
                        onChange={(e) =>
                          setCopyState((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                        className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-serif text-sm text-ink focus:border-accent focus:outline-none"
                      />
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}

          <button
            type="button"
            onClick={() => setCopyState(DEFAULT_SITE_COPY)}
            className="border border-rule px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-ink-secondary hover:border-accent hover:text-ink"
          >
            Restore Default Platform Copy
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          <section className="archival-frame p-6">
            <h2 className="font-display text-2xl font-medium text-ink">
              Default Visitor Theme
            </h2>
            <p className="mt-1 font-serif text-sm text-ink-secondary">
              Choose the starting palette for visitors. They can select any theme from the site header.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {(Object.keys(THEME_PRESETS) as ThemeId[]).map((themeId) => {
                const preset = THEME_PRESETS[themeId];
                const active = defaultTheme === themeId;
                return (
                  <button
                    key={themeId}
                    type="button"
                    onClick={() => {
                      setDefaultTheme(themeId);
                      setTokenOverrides({});
                    }}
                    aria-pressed={active}
                    className={`border p-4 text-left transition-colors ${
                      active
                        ? "border-accent bg-surface"
                        : "border-rule-subtle bg-ground hover:border-rule"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-display text-lg font-medium text-ink">{preset.label}</p>
                      {active && <span className="font-mono text-[9px] uppercase tracking-wider text-accent">Default</span>}
                    </div>
                    <div className="my-3 flex h-2 overflow-hidden">
                      {[preset.tokens.bgPrimary, preset.tokens.accent, preset.tokens.accentSecondary, preset.tokens.highlight, preset.tokens.ornament].map((color, colorIndex) => (
                        <span key={`${themeId}-${colorIndex}`} className="flex-1" style={{ backgroundColor: color }} />
                      ))}
                    </div>
                    <p className="mt-1 font-serif text-xs text-ink-secondary">
                      {preset.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="archival-frame p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-2xl font-medium text-ink">
                  Platform Token Defaults
                </h2>
                <p className="mt-1 font-serif text-sm text-ink-secondary">
                  Optional default overrides applied on top of the selected base
                  environment.
                </p>
              </div>
              {Object.keys(tokenOverrides).length > 0 && (
                <button
                  type="button"
                  onClick={() => setTokenOverrides({})}
                  className="font-mono text-[11px] uppercase tracking-wider text-accent hover:underline"
                >
                  Reset to Preset
                </button>
              )}
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
              {CUSTOMIZABLE_TOKEN_GROUPS.flatMap((g) => g.fields).map((field) => {
                const val =
                  tokenOverrides[field.key] ||
                  baseTokens[field.key as keyof ThemeTokens];
                return (
                  <div
                    key={field.key}
                    className="flex items-center justify-between border border-rule-subtle bg-ground px-3.5 py-2.5"
                  >
                    <span className="font-serif text-sm text-ink">{field.label}</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={val}
                        onChange={(e) =>
                          setTokenOverrides((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                        className="h-7 w-7 cursor-pointer border border-rule bg-transparent p-0"
                      />
                      <span className="font-mono text-xs text-ink-muted">
                        {val.toUpperCase()}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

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
        disabled={isPending}
        className="border border-accent bg-accent px-6 py-3 font-mono text-[11px] uppercase tracking-[0.18em] text-accent-contrast transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {isPending ? "Saving..." : "Save Site Texts & Appearance"}
      </button>
    </form>
  );
}
