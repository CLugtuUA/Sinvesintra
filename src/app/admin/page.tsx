import React from "react";
import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const supabase = await createSupabaseServerClient();

  let counts = {
    publications: 0,
    types: 0,
    categories: 0,
    collections: 0,
    visualWorks: 0,
    products: 0,
  };

  if (supabase) {
    const [pubs, types, cats, cols, visuals, prods] = await Promise.all([
      supabase.from("publications").select("*", { count: "exact", head: true }),
      supabase.from("publication_types").select("*", { count: "exact", head: true }),
      supabase.from("categories").select("*", { count: "exact", head: true }),
      supabase.from("collections").select("*", { count: "exact", head: true }),
      supabase.from("visual_works").select("*", { count: "exact", head: true }),
      supabase.from("bookstore_products").select("*", { count: "exact", head: true }),
    ]);

    counts = {
      publications: pubs.count ?? 0,
      types: types.count ?? 0,
      categories: cats.count ?? 0,
      collections: cols.count ?? 0,
      visualWorks: visuals.count ?? 0,
      products: prods.count ?? 0,
    };
  }

  const metrics = [
    { label: "Publications", value: counts.publications, href: "/admin/publications" },
    { label: "Publication Types", value: counts.types, href: "/admin/types" },
    { label: "Categories", value: counts.categories, href: "/admin/categories" },
    { label: "Collections", value: counts.collections, href: "/admin/collections" },
    { label: "Visual Works", value: counts.visualWorks, href: "/admin/visual-archive" },
    { label: "Bookstore Editions", value: counts.products, href: "/admin/bookstore" },
  ];

  return (
    <div className="space-y-8">
      <header className="border-b border-rule pb-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ornament">
          Pressroom Overview
        </p>
        <h1 className="mt-2 font-display text-3xl font-medium text-ink sm:text-4xl">
          Editorial &amp; Catalog Control
        </h1>
        <p className="mt-2 font-serif text-sm text-ink-secondary">
          Manage all database-driven taxonomies, publications, visual works and films, 3D scenes,
          and PayPal bookstore editions.
        </p>
      </header>

      <div className="grid grid-cols-2 border-t border-l border-rule sm:grid-cols-3">
        {metrics.map((m) => (
          <Link
            key={m.label}
            href={m.href}
            className="border-r border-b border-rule bg-elevated p-5 transition-colors hover:bg-surface"
          >
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
              {m.label}
            </p>
            <p className="mt-3 font-display text-3xl font-medium text-ink">{m.value}</p>
          </Link>
        ))}
      </div>

      <section className="archival-frame p-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ornament">
          Active Stage 3 Modules
        </p>
        <p className="mt-2 font-serif text-sm leading-relaxed text-ink-secondary">
          Custom Publication Types, Categories, Collections, and Site Appearance Defaults
          are active. Begin by defining your custom publication types and disciplinary
          categories before authoring publications in Stage 4.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/admin/types"
            className="border border-rule bg-surface px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-ink hover:border-accent"
          >
            Configure Publication Types
          </Link>
          <Link
            href="/admin/categories"
            className="border border-rule bg-surface px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-ink hover:border-accent"
          >
            Manage Categories
          </Link>
          <Link
            href="/admin/collections"
            className="border border-rule bg-surface px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-ink hover:border-accent"
          >
            Assemble Collections
          </Link>
          <Link
            href="/admin/appearance"
            className="border border-rule bg-surface px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-ink hover:border-accent"
          >
            Site Appearance
          </Link>
        </div>
      </section>
    </div>
  );
}
