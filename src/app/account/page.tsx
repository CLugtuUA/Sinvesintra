import React from "react";
import Link from "next/link";
import { ReaderAccountClient } from "@/components/account/ReaderAccountClient";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const ctx = await requireAuthenticatedUser("/account");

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
        />
      )}
    </div>
  );
}
