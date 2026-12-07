import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyArchiveNotice } from "@/components/layout/EmptyArchiveNotice";
import { PublicationEntryRow } from "@/components/publications/PublicationEntryRow";
import { getPublishedPublications } from "@/lib/editorial/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPublicStorageUrl } from "@/lib/supabase/storage";
import type { Collection } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function CollectionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) notFound();

  const { data: collectionData, error } = await supabase
    .from("collections")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (error || !collectionData) {
    notFound();
  }

  const collection = collectionData as Collection;
  const coverUrl = getPublicStorageUrl("public-media", collection.cover_image_path);
  const publications = await getPublishedPublications({ collectionSlug: slug });

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-8 sm:py-16">
      <div className="mb-6 font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
        <Link href="/collections" className="hover:text-accent">
          Collections
        </Link>{" "}
        <span className="text-ornament">/</span> {collection.title}
      </div>

      <header className="mb-12 grid grid-cols-1 gap-8 border-b border-rule pb-10 md:grid-cols-12">
        <div className={coverUrl ? "md:col-span-8" : "md:col-span-12"}>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ornament">
            Curated Volume
          </p>
          <h1 className="mt-3 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
            {collection.title}
          </h1>
          {collection.subtitle && (
            <p className="mt-3 font-serif text-lg italic text-ink-secondary">
              {collection.subtitle}
            </p>
          )}
          {collection.description && (
            <p className="mt-5 font-serif text-base leading-relaxed text-ink-secondary">
              {collection.description}
            </p>
          )}
        </div>

        {coverUrl && (
          <div className="md:col-span-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={coverUrl}
              alt={collection.title}
              className="w-full border border-rule object-cover"
            />
          </div>
        )}
      </header>

      {publications.length === 0 ? (
        <EmptyArchiveNotice
          code="Volume Index"
          title="No publications assigned to this collection yet."
          description="Publications linked to this collection will appear here in sequence once authored and published."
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
