"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Palette, X } from "lucide-react";
import { useAppearance } from "@/components/appearance/AppearanceProvider";
import { useViewerSession } from "@/components/auth/ViewerSessionProvider";

const PRIMARY_NAV = [
  { href: "/archive", label: "Archive" },
  { href: "/collections", label: "Collections" },
  { href: "/visual-archive", label: "Visual Archive" },
  { href: "/experience", label: "3D Apparatus" },
  { href: "/bookstore", label: "Bookstore" },
  { href: "/newsletter", label: "Newsletter" },
];

export function Masthead() {
  const pathname = usePathname();
  const { state, setEnvironment, setCustomizerOpen } = useAppearance();
  const { isAdmin } = useViewerSession();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="border-b border-rule bg-ground">
      {/* Top archival utility bar */}
      <div className="border-b border-rule-subtle">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2 sm:px-8">
          <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
            <span className="sm:hidden">Sinvesintra</span>
            <span className="hidden sm:inline">Independent Publication Platform</span>
            <span className="hidden text-ornament sm:inline" aria-hidden="true">
              /
            </span>
            <span className="hidden sm:inline">
              {state.environment === "academic"
                ? "Academic · Archival"
                : "Esoteric · Visionary"}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Environment Switcher */}
            <div
              className="inline-flex border border-rule"
              role="group"
              aria-label="Appearance Environment"
            >
              <button
                type="button"
                onClick={() => setEnvironment("academic")}
                className={`px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                  state.environment === "academic"
                    ? "bg-accent text-accent-contrast"
                    : "bg-ground text-ink-secondary hover:bg-surface"
                }`}
              >
                Academic
              </button>
              <button
                type="button"
                onClick={() => setEnvironment("esoteric")}
                className={`border-l border-rule px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                  state.environment === "esoteric"
                    ? "bg-accent text-accent-contrast"
                    : "bg-ground text-ink-secondary hover:bg-surface"
                }`}
              >
                Esoteric
              </button>
            </div>

            {/* Atelier Customizer Trigger */}
            <button
              type="button"
              onClick={() => setCustomizerOpen(true)}
              className="inline-flex items-center gap-1.5 border border-rule bg-elevated px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-ink transition-colors hover:border-accent"
            >
              <Palette className="h-3 w-3 text-ornament" strokeWidth={1.5} />
              <span>Atelier</span>
            </button>

            <Link
              href="/account"
              className="hidden font-mono text-[10px] uppercase tracking-wider text-ink-secondary hover:text-accent sm:inline-block"
            >
              Reader
            </Link>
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
              Folio &amp; Monograph Press
            </span>
            <span className="mt-1 block font-display text-2xl font-medium tracking-tight text-ink transition-colors group-hover:text-accent sm:text-4xl">
              Analytical Musings of Sinvesintra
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
            {PRIMARY_NAV.map((item) => {
              const isActive =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`font-mono text-xs uppercase tracking-[0.16em] transition-colors ${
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
            className="mt-4 border-t border-rule-subtle pt-4 lg:hidden"
          >
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {PRIMARY_NAV.map((item) => {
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
              <li>
                <Link
                  href="/account"
                  onClick={() => setMobileOpen(false)}
                  className="block border border-rule-subtle px-3 py-2 font-mono text-xs uppercase tracking-[0.16em] text-ink-secondary hover:border-rule hover:text-ink"
                >
                  Reader Account
                </Link>
              </li>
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

