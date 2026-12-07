import React from "react";
import { unstable_cache } from "next/cache";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EmptyArchiveNotice } from "@/components/layout/EmptyArchiveNotice";
import { getCachedSiteConfig } from "@/lib/editorial/site-config";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import { getPublicStorageUrl } from "@/lib/supabase/storage";
import type { Collection } from "@/types/database";

export const dynamic = "force-dynamic";

const getPublishedCollections = unstable_cache(
  async (): Promise<Collection[]> => {
    try {
      const supabase = createSupabasePublicClient();
      if (!supabase) return [];
      const { data, error } = await supabase
        .from("collections")
        .select("*")
        .eq("status", "published")
        .order("sort_order", { ascending: true })
        .order("published_at", { ascending: false });

      if (error) return [];
      return (data as Collection[] | null) ?? [];
    } catch {
      return [];
    }
  },
  ["sinvesintra-published-collections"],
  { revalidate: 60, tags: ["catalog"] }
);

export default async function CollectionsPage() {
  const [siteConfig, collections] = await Promise.all([
    getCachedSiteConfig(),
    getPublishedCollections(),
  ]);
  const { copy } = siteConfig;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16">
      <header className="mb-12 border-b border-rule pb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ornament">
          Division II · {copy.div_collections_title}
        </p>
        <h1 className="mt-3 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
          {copy.div_collections_title}
        </h1>
        <p className="mt-4 max-w-2xl font-serif text-base leading-relaxed text-ink-secondary">
          {copy.div_collections_summary}
        </p>
      </header>

      {collections.length === 0 ? (
        <EmptyArchiveNotice
          code="Division II · Empty"
          title="No collections assembled."
          description="Collections will appear here once created and published through the Administrative Dashboard."
          adminHref="/admin/collections"
          adminLabel="Manage Collections"
        />
      ) : (
        <div className="grid grid-cols-1 border-t border-l border-rule md:grid-cols-2 lg:grid-cols-3">
          {collections.map((collection) => {
            const coverUrl = getPublicStorageUrl(
              "public-media",
              collection.cover_image_path
            );
            return (
              <Link
                key={collection.id}
                href={`/collections/${collection.slug}`}
                className="group flex flex-col justify-between border-r border-b border-rule bg-ground p-6 transition-colors hover:bg-surface"
              >
                <div>
                  {coverUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={coverUrl}
                      alt={collection.title}
                      className="mb-5 aspect-[4/3] w-full border border-rule object-cover"
                    />
                  )}
                  <h2 className="font-display text-2xl font-medium text-ink group-hover:text-accent">
                    {collection.title}
                  </h2>
                  {collection.subtitle && (
                    <p className="mt-1 font-serif text-sm italic text-ink-secondary">
                      {collection.subtitle}
                    </p>
                  )}
                  {collection.description && (
                    <p className="mt-3 line-clamp-3 font-serif text-sm leading-relaxed text-ink-secondary">
                      {collection.description}
                    </p>
                  )}
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-rule-subtle pt-4 font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted group-hover:text-ink">
                  <span>Inspect Volume</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
