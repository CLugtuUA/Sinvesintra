import React from "react";
import Link from "next/link";
import { ReaderAccountClient } from "@/components/account/ReaderAccountClient";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const ctx = await requireAuthenticatedUser("/account");

  let bookmarks: Array<{ id: string; slug: string; title: string }> = [];
  let notes: Array<{
    id: string;
    anchor_ref: string;
    body: string;
    publication_slug: string | null;
    publication_title: string | null;
  }> = [];
  let editions: Array<{
    id: string;
    productId: string;
    title: string;
    slug: string;
    productType: string;
    hasAsset: boolean;
  }> = [];

  if (ctx.isConfigured && ctx.schemaReady && ctx.user) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const [bmRes, notesRes, entRes] = await Promise.all([
        supabase
          .from("bookmarks")
          .select("publications(id, slug, title)")
          .eq("user_id", ctx.user.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("reader_notes")
          .select("id, anchor_ref, body, publications(slug, title)")
          .eq("user_id", ctx.user.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("entitlements")
          .select(
            "id, bookstore_products(id, slug, title, product_type, asset_storage_path)"
          )
          .eq("user_id", ctx.user.id)
          .order("granted_at", { ascending: false }),
      ]);

      bookmarks = (bmRes.data ?? [])
        .map(
          (row) =>
            row.publications as unknown as {
              id: string;
              slug: string;
              title: string;
            } | null
        )
        .filter((p): p is { id: string; slug: string; title: string } => Boolean(p));

      notes = (notesRes.data ?? []).map((row) => {
        const pub = row.publications as unknown as {
          slug: string;
          title: string;
        } | null;
        return {
          id: row.id,
          anchor_ref: row.anchor_ref,
          body: row.body,
          publication_slug: pub?.slug ?? null,
          publication_title: pub?.title ?? null,
        };
      });

      editions = (entRes.data ?? [])
        .map((row) => {
          const prod = row.bookstore_products as unknown as {
            id: string;
            slug: string;
            title: string;
            product_type: string;
            asset_storage_path: string | null;
          } | null;
          if (!prod) return null;
          return {
            id: row.id,
            productId: prod.id,
            title: prod.title,
            slug: prod.slug,
            productType: prod.product_type,
            hasAsset: Boolean(prod.asset_storage_path),
          };
        })
        .filter((e): e is NonNullable<typeof e> => Boolean(e));
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16">
      <header className="mb-10 border-b border-rule pb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ornament">
          Reader Sanctuary
        </p>
        <h1 className="mt-3 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
          Reader Account &amp; Library
        </h1>
        <p className="mt-4 max-w-2xl font-serif text-base leading-relaxed text-ink-secondary">
          Manage your reader identity, synchronize Atelier appearance preferences, and
          access your personal library.
        </p>
      </header>

      {!ctx.isConfigured ? (
        <div className="archival-frame p-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
            Supabase Not Configured
          </p>
          <p className="mt-3 font-serif text-base text-ink-secondary">
            Add Supabase credentials to <code className="font-mono text-xs">.env.local</code>{" "}
            to enable authentication.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block border border-rule px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-ink"
          >
            Return Home
          </Link>
        </div>
      ) : (
        <ReaderAccountClient
          email={ctx.user?.email ?? ""}
          profile={ctx.profile}
          schemaReady={ctx.schemaReady}
          bookmarks={bookmarks}
          notes={notes}
          editions={editions}
        />
      )}
    </div>
  );
}
