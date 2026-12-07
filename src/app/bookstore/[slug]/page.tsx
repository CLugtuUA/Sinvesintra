import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PayPalCheckoutWidget } from "@/components/bookstore/PayPalCheckoutWidget";
import { getPayPalConfig } from "@/lib/paypal/server";
import { getPayMongoConfig } from "@/lib/paymongo/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getAuthSessionContext } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPublicStorageUrl } from "@/lib/supabase/storage";
import { formatPriceCents } from "@/lib/utils/currency";
import type { BookstoreProduct } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function BookstoreEditionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) notFound();

  const { data: productData, error } = await supabase
    .from("bookstore_products")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (error || !productData) {
    notFound();
  }

  const product = productData as BookstoreProduct;
  const authCtx = await getAuthSessionContext();

  let hasEntitlement = false;
  if (authCtx.user) {
    const admin = createSupabaseAdminClient();
    const checker = admin ?? supabase;
    const { data: ent } = await checker
      .from("entitlements")
      .select("id")
      .eq("product_id", product.id)
      .eq("user_id", authCtx.user.id)
      .maybeSingle();
    hasEntitlement = Boolean(ent) || authCtx.profile?.role === "admin";
  }

  const previewUrl = getPublicStorageUrl("public-media", product.preview_image_path);
  const paypalConfig = getPayPalConfig();
  const paymongoConfig = getPayMongoConfig();

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-8 sm:py-16">
      <div className="mb-8 font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
        <Link href="/bookstore" className="hover:text-accent">
          Digital Bookstore
        </Link>{" "}
        <span className="text-ornament">/</span> {product.title}
      </div>

      <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
        {previewUrl && (
          <div className="md:col-span-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt={product.title}
              className="w-full border border-rule object-cover"
            />
          </div>
        )}

        <div className={previewUrl ? "md:col-span-7" : "md:col-span-12"}>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ornament">
            {product.product_type.replace("_", " ")}
          </p>
          <h1 className="mt-3 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
            {product.title}
          </h1>

          <p className="mt-4 font-mono text-2xl text-ink">
            {product.price_cents === 0
              ? "Complimentary"
              : formatPriceCents(product.price_cents, product.currency)}
          </p>

          {product.description && (
            <p className="mt-6 font-serif text-base leading-relaxed text-ink-secondary">
              {product.description}
            </p>
          )}

          <div className="mt-8">
            <PayPalCheckoutWidget
              productId={product.id}
              slug={product.slug}
              priceCents={product.price_cents}
              currency={product.currency}
              hasAsset={Boolean(product.asset_storage_path)}
              isVideo={product.product_type === "video"}
              isSignedIn={Boolean(authCtx.user)}
              hasEntitlement={hasEntitlement}
              paypalClientId={paypalConfig.isConfigured ? paypalConfig.clientId : ""}
              gcashConfigured={paymongoConfig.isCheckoutConfigured}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
