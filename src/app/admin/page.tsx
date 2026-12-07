import React from "react";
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
    { label: "Publications", value: counts.publications },
    { label: "Publication Types", value: counts.types },
    { label: "Categories", value: counts.categories },
    { label: "Collections", value: counts.collections },
    { label: "Visual Works", value: counts.visualWorks },
    { label: "Bookstore Editions", value: counts.products },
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
          Manage all database-driven taxonomies, publications, visual plates, 3D scenes,
          and PayPal bookstore editions.
        </p>
      </header>

      <div className="grid grid-cols-2 border-t border-l border-rule sm:grid-cols-3">
        {metrics.map((m) => (
          <div key={m.label} className="border-r border-b border-rule bg-elevated p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
              {m.label}
            </p>
            <p className="mt-3 font-display text-3xl font-medium text-ink">{m.value}</p>
          </div>
        ))}
      </div>

      <section className="archival-frame p-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ornament">
          Stage Status
        </p>
        <p className="mt-2 font-serif text-sm leading-relaxed text-ink-secondary">
          Stage 2 authentication and role-based access control are active. Taxonomy CRUD
          modules (Publication Types, Categories, Collections, and Appearance Defaults) will
          be mounted in Stage 3.
        </p>
      </section>
    </div>
  );
}
