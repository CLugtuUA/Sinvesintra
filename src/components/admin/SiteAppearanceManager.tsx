"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateSiteSettingsAction } from "@/app/admin/actions";
import {
  CUSTOMIZABLE_TOKEN_GROUPS,
  ENVIRONMENT_PRESETS,
  type EnvironmentMode,
  type ThemeTokens,
} from "@/lib/theme/tokens";
import type { SiteSettings } from "@/types/database";

interface SiteAppearanceManagerProps {
  initialSettings: SiteSettings | null;
}

export function SiteAppearanceManager({
  initialSettings,
}: SiteAppearanceManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [defaultEnv, setDefaultEnv] = useState<EnvironmentMode>(
    initialSettings?.default_environment ?? "academic"
  );
  const [tokenOverrides, setTokenOverrides] = useState<Record<string, string>>(
    initialSettings?.default_tokens ?? {}
  );
  const [prospectusHeading, setProspectusHeading] = useState(
    (initialSettings?.homepage_config?.prospectus_heading as string) ?? ""
  );
  const [prospectusSummary, setProspectusSummary] = useState(
    (initialSettings?.homepage_config?.prospectus_summary as string) ?? ""
  );

  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const baseTokens = ENVIRONMENT_PRESETS[defaultEnv].tokens;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setError(null);

    startTransition(async () => {
      const res = await updateSiteSettingsAction({
        default_environment: defaultEnv,
        default_tokens: tokenOverrides,
        homepage_config: {
          prospectus_heading: prospectusHeading.trim() || undefined,
          prospectus_summary: prospectusSummary.trim() || undefined,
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
      <section className="archival-frame p-6">
        <h2 className="font-display text-2xl font-medium text-ink">
          Default Visitor Environment
        </h2>
        <p className="mt-1 font-serif text-sm text-ink-secondary">
          Select which environment new visitors experience prior to their own Atelier
          customization.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {(Object.keys(ENVIRONMENT_PRESETS) as EnvironmentMode[]).map((env) => {
            const preset = ENVIRONMENT_PRESETS[env];
            const active = defaultEnv === env;
            return (
              <button
                key={env}
                type="button"
                onClick={() => {
                  setDefaultEnv(env);
                  setTokenOverrides({});
                }}
                className={`border p-4 text-left transition-colors ${
                  active
                    ? "border-accent bg-surface"
                    : "border-rule-subtle bg-ground hover:border-rule"
                }`}
              >
                <p className="font-display text-lg font-medium text-ink">
                  {preset.label}
                </p>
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
              Optional default overrides applied on top of the selected base environment.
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

      <section className="archival-frame space-y-4 p-6">
        <h2 className="font-display text-2xl font-medium text-ink">
          Homepage Prospectus Overrides
        </h2>
        <p className="font-serif text-sm text-ink-secondary">
          Optionally override the homepage opening heading and summary from the database.
        </p>

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
            Prospectus Heading (Optional)
          </label>
          <input
            type="text"
            value={prospectusHeading}
            onChange={(e) => setProspectusHeading(e.target.value)}
            placeholder="Leave blank to use default disciplinary heading"
            className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-serif text-sm text-ink focus:border-accent focus:outline-none"
          />
        </div>

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-wider text-ink-muted">
            Prospectus Summary (Optional)
          </label>
          <textarea
            rows={3}
            value={prospectusSummary}
            onChange={(e) => setProspectusSummary(e.target.value)}
            placeholder="Leave blank to use default architectural summary"
            className="mt-1.5 w-full border border-rule bg-ground px-3 py-2 font-serif text-sm text-ink focus:border-accent focus:outline-none"
          />
        </div>
      </section>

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
        {isPending ? "Saving..." : "Save Site Appearance Defaults"}
      </button>
    </form>
  );
}
