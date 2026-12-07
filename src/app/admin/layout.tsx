import React from "react";
import Link from "next/link";
import { AdminNav } from "@/components/admin/AdminNav";
import { AdminProfileControls } from "@/components/admin/AdminProfileControls";
import { requireAdminSession } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireAdminSession();

  if (!ctx.isConfigured) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-8">
        <div className="archival-frame p-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
            Configuration Required
          </p>
          <h1 className="mt-2 font-display text-3xl font-medium text-ink">
            Administrative Pressroom
          </h1>
          <p className="mt-3 font-serif text-base text-ink-secondary">
            Configure Supabase environment variables in{" "}
            <code className="font-mono text-xs">.env.local</code> before opening the
            administrative dashboard.
          </p>
        </div>
      </div>
    );
  }

  if (!ctx.schemaReady) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-8">
        <div className="archival-frame p-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
            Schema Migration Required
          </p>
          <h1 className="mt-2 font-display text-3xl font-medium text-ink">
            Database Tables Not Found
          </h1>
          <p className="mt-3 font-serif text-base leading-relaxed text-ink-secondary">
            Your Supabase connection is live, but the required migrations have not been
            applied yet. Execute these files in order inside your Supabase SQL Editor:
          </p>
          <ol className="mt-5 list-decimal space-y-1.5 pl-5 font-mono text-xs text-ink">
            <li>supabase/migrations/0001_initial_schema.sql</li>
            <li>supabase/migrations/0002_rls_policies.sql</li>
            <li>supabase/migrations/0003_storage_buckets.sql</li>
            <li>supabase/migrations/0004_admin_sinvesintra.sql</li>
            <li>supabase/migrations/0005_table_grants_and_backfill.sql</li>
            <li>supabase/migrations/0006_admin_access_controls.sql</li>
            <li>supabase/migrations/0007_promote_sivougastrell_admin.sql</li>
            <li>supabase/migrations/0008_reader_feedback.sql</li>
            <li>supabase/migrations/0009_six_editorial_themes.sql</li>
          </ol>
        </div>
      </div>
    );
  }

  if (!ctx.isAdmin) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-8">
        <div className="archival-frame p-8 sm:p-10">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent">
            Access Restricted · Role Check
          </p>
          <h1 className="mt-2 font-display text-3xl font-medium text-ink">
            Administrator Privileges Required
          </h1>
          <p className="mt-3 font-serif text-base leading-relaxed text-ink-secondary">
            Signed in as <span className="font-mono text-xs text-ink">{ctx.user?.email}</span>{" "}
            with role <span className="font-mono text-xs text-ink">{ctx.profile?.role ?? "reader"}</span>.
            Ask an existing administrator to approve this email under Access &amp; Security.
            For initial setup, apply the bootstrap migration before signing in.
          </p>
          <div className="mt-6 flex gap-3">
            <Link
              href="/account"
              className="border border-rule px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-ink hover:border-accent"
            >
              Go to Reader Account
            </Link>
            <Link
              href="/"
              className="border border-rule-subtle px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-ink-secondary hover:border-rule"
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <div className="border border-rule bg-surface p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-ornament">
              Pressroom Governance
            </p>
            <p className="mt-1 font-display text-xl font-medium text-ink">
              Administration
            </p>
            <AdminNav />
            {ctx.user && (
              <AdminProfileControls
                email={ctx.user.email ?? "Administrator account"}
                initialDisplayName={ctx.profile?.display_name ?? ""}
              />
            )}
          </div>
        </aside>

        <div className="lg:col-span-9">{children}</div>
      </div>
    </div>
  );
}
