"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Palette, X } from "lucide-react";
import { useAppearance } from "@/components/appearance/AppearanceProvider";
import { useViewerSession } from "@/components/auth/ViewerSessionProvider";
import type { SiteCopyConfig } from "@/lib/editorial/site-config";
import { THEME_PRESETS, type ThemeId } from "@/lib/theme/tokens";

export function Masthead({ copy }: { copy: SiteCopyConfig }) {
  const pathname = usePathname();
  const { state, setTheme, setCustomizerOpen } = useAppearance();
  const { isAdmin } = useViewerSession();
  const [navigationOpen, setNavigationOpen] = useState(false);

  useEffect(() => {
    if (!navigationOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setNavigationOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [navigationOpen]);

  const primaryNav = [
    { href: "/", label: "Home" },
    { href: "/archive", label: copy.nav_archive },
    { href: "/collections", label: copy.nav_collections },
    { href: "/visual-archive", label: copy.nav_visual_archive },
    { href: "/experience", label: copy.nav_experience },
    { href: "/bookstore", label: copy.nav_bookstore },
    { href: "/newsletter", label: copy.nav_newsletter },
  ];

  function isActive(href: string) {
    return href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header className="site-masthead sticky top-0 z-40 border-b border-rule bg-ground/95">
      {/* Editorial utility bar */}
      <div className="border-b border-rule-subtle">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2 sm:px-8">
          <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
            <span className="sm:hidden">{copy.top_bar_mobile_label}</span>
            <span className="hidden sm:inline">{copy.top_bar_label}</span>
            <span className="hidden text-ornament sm:inline" aria-hidden="true">
              /
            </span>
            <span className="hidden sm:inline">{THEME_PRESETS[state.theme].label}</span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <label className="sr-only" htmlFor="header-theme-select">Color theme</label>
            <select
              id="header-theme-select"
              value={state.theme}
              onChange={(event) => setTheme(event.target.value as ThemeId)}
              className="max-w-32 border border-rule bg-ground px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-ink outline-none transition-colors hover:border-accent sm:max-w-none"
            >
              {Object.entries(THEME_PRESETS).map(([themeId, preset]) => (
                <option key={themeId} value={themeId}>{preset.label}</option>
              ))}
            </select>

            {/* Design settings trigger */}
            <button
              type="button"
              onClick={() => setCustomizerOpen(true)}
              className="inline-flex items-center gap-1.5 border border-rule bg-elevated px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-ink transition-colors hover:border-accent"
            >
              <Palette className="h-3 w-3 text-ornament" strokeWidth={1.5} />
              <span className="hidden sm:inline">Design</span>
              <span className="sm:hidden">Theme</span>
            </button>

            {isAdmin && (
              <Link
                href="/admin"
                className="hidden font-mono text-[10px] uppercase tracking-wider text-accent hover:underline sm:inline-block"
              >
                Admin
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Main Title & Navigation Row */}
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8">
        <div className="grid grid-cols-[2.5rem_minmax(0,1fr)_2.5rem] items-center gap-3 xl:flex xl:justify-between">
          <button
            type="button"
            onClick={() => setNavigationOpen((prev) => !prev)}
            aria-label={navigationOpen ? "Close site navigation" : "Open site navigation"}
            aria-expanded={navigationOpen}
            className="flex h-10 w-10 items-center justify-center border border-rule text-ink transition-colors hover:border-accent hover:text-accent xl:hidden"
          >
            {navigationOpen ? (
              <X className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Menu className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>

          <Link href="/" className="group inline-block min-w-0 text-center xl:text-left">
            <span className="block font-mono text-[10px] uppercase tracking-[0.28em] text-ornament">
              {copy.masthead_kicker}
            </span>
            <span className="mt-1 block font-display text-xl font-medium tracking-tight text-ink transition-colors group-hover:text-accent sm:text-3xl xl:text-4xl">
              {copy.masthead_title}
            </span>
          </Link>

          <span aria-hidden="true" className="xl:hidden" />

          <nav className="masthead-primary-nav hidden items-center gap-4 xl:flex" aria-label="Primary navigation">
            {primaryNav.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`masthead-primary-link ${active ? "is-active" : ""}`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {navigationOpen && (
        <>
          <button type="button" className="left-nav-scrim" aria-label="Close site navigation" onClick={() => setNavigationOpen(false)} />
          <aside className="left-navigation" aria-label="Site navigation">
            <div className="left-navigation-heading">
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-ornament">Index</span>
              <button type="button" className="left-navigation-close" aria-label="Close site navigation" onClick={() => setNavigationOpen(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav aria-label="Primary Navigation">
              <ul className="mt-5 space-y-1">
                {primaryNav.map((item, index) => {
                  const active = isActive(item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setNavigationOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={`left-navigation-link ${active ? "is-active" : ""}`}
                      >
                        <span className="font-mono text-[9px] text-ornament">{String(index + 1).padStart(2, "0")}</span>
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
                {isAdmin && (
                  <li>
                    <Link href="/admin" onClick={() => setNavigationOpen(false)} className="left-navigation-link">
                      <span className="font-mono text-[9px] text-ornament">AD</span>
                      <span>Administration</span>
                    </Link>
                  </li>
                )}
              </ul>
            </nav>
            <p className="mt-auto border-t border-rule-subtle pt-4 font-mono text-[9px] uppercase tracking-[0.18em] text-ink-muted">
              {copy.masthead_title}
            </p>
          </aside>
        </>
      )}
    </header>
  );
}
