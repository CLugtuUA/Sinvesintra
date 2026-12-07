"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ADMIN_MODULES = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/publications", label: "Publications" },
  { href: "/admin/types", label: "Publication Types" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/collections", label: "Collections" },
  { href: "/admin/visual-archive", label: "Visual Archive" },
  { href: "/admin/3d-scenes", label: "3D Exhibition" },
  { href: "/admin/bookstore", label: "Bookstore" },
  { href: "/admin/newsletter", label: "Newsletter" },
  { href: "/admin/feedback", label: "Reader Feedback" },
  { href: "/admin/appearance", label: "Site Texts & Theme" },
  { href: "/admin/analytics", label: "Analytics" },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin Modules" className="mt-5 border-t border-rule-subtle pt-4">
      <ul className="space-y-1">
        {ADMIN_MODULES.map((mod) => {
          const active = mod.exact
            ? pathname === mod.href
            : pathname === mod.href || pathname.startsWith(`${mod.href}/`);
          return (
            <li key={mod.href}>
              <Link
                href={mod.href}
                className={`block border px-3 py-2 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                  active
                    ? "border-accent bg-elevated text-accent"
                    : "border-transparent text-ink-secondary hover:border-rule-subtle hover:bg-elevated hover:text-ink"
                }`}
              >
                {mod.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
