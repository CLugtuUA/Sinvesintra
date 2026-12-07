import React from "react";
import { unstable_cache } from "next/cache";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EmptyArchiveNotice } from "@/components/layout/EmptyArchiveNotice";
import { getCachedSiteConfig } from "@/lib/editorial/site-config";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import { getPublicStorageUrl } from "@/lib/supabase/storage";
import { formatPriceCents } from "@/lib/utils/currency";
import type { BookstoreProduct } from "@/types/database";

export const dynamic = "force-dynamic";

const getCachedBookstoreProducts = unstable_cache(
  async (): Promise<BookstoreProduct[]> => {
    try {
      const supabase = createSupabasePublicClient();
      if (!supabase) return [];
      const { data } = await supabase
        .from("bookstore_products")
        .select("*")
        .eq("status", "published")
        .neq("product_type", "video")
        .order("created_at", { ascending: false });
      return (data as BookstoreProduct[] | null) ?? [];
    } catch {
      return [];
    }
  },
  ["sinvesintra-bookstore-products"],
  { revalidate: 60, tags: ["catalog"] }
);

export default async function BookstorePage() {
  const [siteConfig, products] = await Promise.all([
    getCachedSiteConfig(),
    getCachedBookstoreProducts(),
  ]);

  const { copy } = siteConfig;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16">
      <header className="mb-12 border-b border-rule pb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ornament">
          Division V · {copy.div_bookstore_title}
        </p>
        <h1 className="mt-3 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
          {copy.div_bookstore_title}
        </h1>
        <p className="mt-4 max-w-2xl font-serif text-base leading-relaxed text-ink-secondary">
          {copy.div_bookstore_summary}
        </p>
      </header>

      {products.length === 0 ? (
        <EmptyArchiveNotice
          code="Division V · Empty"
          title="No editions listed for sale."
          description="Digital editions, pricing, and PayPal checkout products are database-managed and will appear here once published in the Administrative Dashboard."
          adminHref="/admin/bookstore"
          adminLabel="Manage Bookstore"
        />
      ) : (
        <div className="grid grid-cols-1 border-t border-l border-rule md:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => {
            const previewUrl = getPublicStorageUrl(
              "public-media",
              product.preview_image_path
            );
            return (
              <Link
                key={product.id}
                href={`/bookstore/${product.slug}`}
                className="group flex flex-col justify-between border-r border-b border-rule bg-ground p-6 transition-colors hover:bg-surface"
              >
                <div>
                  {previewUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={previewUrl}
                      alt={product.title}
                      className="mb-5 aspect-[3/4] w-full border border-rule object-cover"
                    />
                  )}

                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-ornament">
                    <span>{product.product_type.replace("_", " ")}</span>
                    <span className="text-ink">
                      {product.price_cents === 0
                        ? "Complimentary"
                        : formatPriceCents(product.price_cents, product.currency)}
                    </span>
                  </div>

                  <h2 className="mt-3 font-display text-2xl font-medium text-ink group-hover:text-accent">
                    {product.title}
                  </h2>

                  {product.description && (
                    <p className="mt-3 line-clamp-3 font-serif text-sm leading-relaxed text-ink-secondary">
                      {product.description}
                    </p>
                  )}
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-rule-subtle pt-4 font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted group-hover:text-ink">
                  <span>Inspect Edition</span>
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
