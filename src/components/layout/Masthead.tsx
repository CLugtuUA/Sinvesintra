"use client";

import React, { useState } from "react";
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
  const [mobileOpen, setMobileOpen] = useState(false);

  const primaryNav = [
    { href: "/archive", label: copy.nav_archive },
    { href: "/collections", label: copy.nav_collections },
    { href: "/visual-archive", label: copy.nav_visual_archive },
    { href: "/experience", label: copy.nav_experience },
    { href: "/bookstore", label: copy.nav_bookstore },
    { href: "/newsletter", label: copy.nav_newsletter },
  ];

  return (
    <header className="site-masthead sticky top-0 z-40 border-b border-rule bg-ground/90 backdrop-blur-xl">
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
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="group inline-block">
            <span className="block font-mono text-[10px] uppercase tracking-[0.28em] text-ornament">
              {copy.masthead_kicker}
            </span>
            <span className="mt-1 block font-display text-2xl font-medium tracking-tight text-ink transition-colors group-hover:text-accent sm:text-4xl">
              {copy.masthead_title}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            className="flex h-10 w-10 items-center justify-center border border-rule text-ink lg:hidden"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Menu className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>
        </div>

        {/* Desktop Nav */}
        <nav
          aria-label="Primary Navigation"
          className="mt-5 hidden border-t border-rule-subtle pt-4 lg:block"
        >
          <ul className="flex flex-wrap items-center gap-x-8 gap-y-2">
            {primaryNav.map((item) => {
              const isActive =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`site-nav-link font-mono text-xs uppercase tracking-[0.16em] transition-colors ${
                      isActive
                        ? "border-b border-accent pb-1 text-accent"
                        : "text-ink-secondary hover:text-ink"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Mobile Nav */}
        {mobileOpen && (
          <nav
            aria-label="Mobile Navigation"
            className="mobile-nav-panel mt-4 border-t border-rule-subtle pt-4 lg:hidden"
          >
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {primaryNav.map((item) => {
                const isActive =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`block border px-3 py-2 font-mono text-xs uppercase tracking-[0.16em] ${
                        isActive
                          ? "border-accent bg-surface text-accent"
                          : "border-rule-subtle text-ink-secondary hover:border-rule hover:text-ink"
                      }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
              {isAdmin && (
                <li>
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="block border border-accent px-3 py-2 font-mono text-xs uppercase tracking-[0.16em] text-accent hover:bg-surface"
                  >
                    Administrative Dashboard
                  </Link>
                </li>
              )}
            </ul>
          </nav>
        )}
      </div>
    </header>
  );
}
