import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PayPalCheckoutWidget } from "@/components/bookstore/PayPalCheckoutWidget";
import { getPayPalConfig } from "@/lib/paypal/server";
import { getPayMongoConfig } from "@/lib/paymongo/server";
import { getAuthSessionContext } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPublicStorageUrl } from "@/lib/supabase/storage";
import { formatPriceCents } from "@/lib/utils/currency";
import type { BookstoreProduct, VisualWork } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function VisualFilmPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ payment?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const supabase = await createSupabaseServerClient();
  if (!supabase) notFound();

  const { data: workData, error: workError } = await supabase
    .from("visual_works")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (workError) throw new Error(`Unable to load film: ${workError.message}`);
  const work = workData as VisualWork | null;
  if (!work || work.media_type !== "video" || !work.video_product_id) notFound();

  const { data: productData, error: productError } = await supabase
    .from("bookstore_products")
    .select("*")
    .eq("id", work.video_product_id)
    .eq("status", "published")
    .maybeSingle();

  if (productError) throw new Error(`Unable to load film access: ${productError.message}`);
  const product = productData as BookstoreProduct | null;
  if (!product || product.product_type !== "video" || !work.video_path) notFound();

  const auth = await getAuthSessionContext({ skipIfNoCookie: true });
  let hasEntitlement = auth.isAdmin;
  if (auth.user && product.price_cents > 0 && !hasEntitlement) {
    const { data: entitlement, error: entitlementError } = await supabase
      .from("entitlements")
      .select("id")
      .eq("product_id", product.id)
      .eq("user_id", auth.user.id)
      .maybeSingle();
    if (entitlementError) {
      throw new Error(`Unable to verify film access: ${entitlementError.message}`);
    }
    hasEntitlement = Boolean(entitlement);
  }

  const canWatch = product.price_cents === 0 || hasEntitlement;
  const posterUrl = getPublicStorageUrl("public-media", work.image_path);
  const paypalConfig = getPayPalConfig();
  const paymongoConfig = getPayMongoConfig();

  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-8 sm:py-16">
      <div className="mb-8 font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
        <Link href="/visual-archive" className="hover:text-accent">
          Visual Archive
        </Link>{" "}
        <span className="text-ornament">/</span> Film
      </div>

      <header className="mb-8 border-b border-rule pb-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ornament">
          {work.medium || "Short Film"}
          {work.year_label ? ` · ${work.year_label}` : ""}
        </p>
        <h1 className="mt-3 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
          {work.title}
        </h1>
        <p className="mt-4 font-mono text-lg text-ink">
          {product.price_cents === 0
            ? "Free to watch"
            : formatPriceCents(product.price_cents, product.currency)}
        </p>
      </header>

      {query.payment === "success" && !canWatch && (
        <p className="mb-6 border border-ornament bg-surface p-4 font-serif text-sm text-ink-secondary">
          GCash payment confirmation is pending. This page will unlock the film after PayMongo
          verifies the payment; refresh in a moment if it remains locked.
        </p>
      )}
      {query.payment === "cancelled" && (
        <p className="mb-6 border border-rule bg-surface p-4 font-serif text-sm text-ink-secondary">
          Checkout was not completed. You can try again below.
        </p>
      )}

      {canWatch ? (
        <video
          controls
          playsInline
          preload="metadata"
          poster={posterUrl ?? undefined}
          aria-label={work.title}
          className="aspect-video w-full border border-rule bg-black"
          src={`/api/visual-archive/${encodeURIComponent(work.slug)}/video`}
        >
          Your browser does not support HTML video.
        </video>
      ) : (
        <section className="mx-auto max-w-xl border border-rule bg-surface p-6">
          <h2 className="font-display text-2xl font-medium text-ink">
            Watch this short film
          </h2>
          {work.caption && (
            <p className="mt-3 font-serif text-sm leading-relaxed text-ink-secondary">
              {work.caption}
            </p>
          )}
          <div className="mt-6">
            <PayPalCheckoutWidget
              productId={product.id}
              slug={product.slug}
              priceCents={product.price_cents}
              currency={product.currency}
              hasAsset
              isVideo
              isSignedIn={Boolean(auth.user)}
              hasEntitlement={hasEntitlement}
              paypalClientId={paypalConfig.isConfigured ? paypalConfig.clientId : ""}
              gcashConfigured={paymongoConfig.isCheckoutConfigured}
            />
          </div>
        </section>
      )}

      {canWatch && work.caption && (
        <p className="mt-6 max-w-3xl font-serif text-base leading-relaxed text-ink-secondary">
          {work.caption}
        </p>
      )}
    </main>
  );
}
