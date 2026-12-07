import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyArchiveNotice } from "@/components/layout/EmptyArchiveNotice";
import { PublicationEntryRow } from "@/components/publications/PublicationEntryRow";
import { getPublishedPublications } from "@/lib/editorial/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Category } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function CategoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) notFound();

  const { data: categoryData, error } = await supabase
    .from("categories")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error || !categoryData) {
    notFound();
  }

  const category = categoryData as Category;
  const publications = await getPublishedPublications({ categorySlug: slug });

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-8 sm:py-16">
      <div className="mb-6 font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
        <Link href="/archive" className="hover:text-accent">
          Archive
        </Link>{" "}
        <span className="text-ornament">/</span> Category
      </div>

      <header className="mb-12 border-b border-rule pb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ornament">
          Disciplinary Category
        </p>
        <h1 className="mt-3 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
          {category.name}
        </h1>
        {category.description && (
          <p className="mt-4 max-w-2xl font-serif text-base leading-relaxed text-ink-secondary">
            {category.description}
          </p>
        )}
      </header>

      {publications.length === 0 ? (
        <EmptyArchiveNotice
          code="Category Index"
          title="No published works in this category yet."
          description="Publications assigned to this category will appear here once authored and published."
          adminHref="/admin/publications"
          adminLabel="Open Publications Studio"
        />
      ) : (
        <div className="border-t border-rule">
          {publications.map((pub, idx) => (
            <PublicationEntryRow key={pub.id} publication={pub} index={idx} />
          ))}
        </div>
      )}
    </div>
  );
}
