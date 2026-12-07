import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyArchiveNotice } from "@/components/layout/EmptyArchiveNotice";
import { PublicationEntryRow } from "@/components/publications/PublicationEntryRow";
import { getPublishedPublications } from "@/lib/editorial/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { PublicationType } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function PublicationTypeDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) notFound();

  const { data: typeData, error } = await supabase
    .from("publication_types")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error || !typeData) {
    notFound();
  }

  const pubType = typeData as PublicationType;
  const publications = await getPublishedPublications({ typeSlug: slug });

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-8 sm:py-16">
      <div className="mb-6 font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
        <Link href="/archive" className="hover:text-accent">
          Archive
        </Link>{" "}
        <span className="text-ornament">/</span> Publication Type
      </div>

      <header className="mb-12 border-b border-rule pb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ornament">
          Format · {pubType.layout_template}
        </p>
        <h1 className="mt-3 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
          {pubType.name}
        </h1>
        {pubType.description && (
          <p className="mt-4 max-w-2xl font-serif text-base leading-relaxed text-ink-secondary">
            {pubType.description}
          </p>
        )}
      </header>

      {publications.length === 0 ? (
        <EmptyArchiveNotice
          code="Publication Type Index"
          title="No works published under this format yet."
          description="Publications authored with this custom type will appear here once published."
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
