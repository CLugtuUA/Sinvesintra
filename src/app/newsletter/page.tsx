import React from "react";
import { unstable_cache } from "next/cache";
import { EmptyArchiveNotice } from "@/components/layout/EmptyArchiveNotice";
import { NewsletterSignupForm } from "@/components/newsletter/NewsletterSignupForm";
import { renderScholarlyMarkdown } from "@/lib/editorial/markdown";
import { getCachedSiteConfig } from "@/lib/editorial/site-config";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

interface SentIssue {
  id: string;
  subject: string;
  body_markdown: string;
  sent_at: string | null;
}

const getCachedSentIssues = unstable_cache(
  async (): Promise<SentIssue[]> => {
    try {
      const admin = createSupabaseAdminClient();
      if (!admin) return [];
      const { data } = await admin
        .from("newsletter_issues")
        .select("id, subject, body_markdown, sent_at")
        .eq("status", "sent")
        .order("sent_at", { ascending: false });
      return (data as SentIssue[] | null) ?? [];
    } catch {
      return [];
    }
  },
  ["sinvesintra-sent-newsletters"],
  { revalidate: 60, tags: ["catalog"] }
);

export default async function NewsletterPage() {
  const [siteConfig, sentIssues] = await Promise.all([
    getCachedSiteConfig(),
    getCachedSentIssues(),
  ]);

  const { copy } = siteConfig;

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-8 sm:py-16">
      <header className="mb-12 border-b border-rule pb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ornament">
          Division VI · {copy.div_newsletter_title}
        </p>
        <h1 className="mt-3 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
          {copy.div_newsletter_title}
        </h1>
        <p className="mt-4 max-w-2xl font-serif text-base leading-relaxed text-ink-secondary">
          {copy.div_newsletter_summary}
        </p>
      </header>

      <div className="space-y-14">
        <NewsletterSignupForm />

        <section aria-labelledby="dispatches-heading" className="space-y-6">
          <h2
            id="dispatches-heading"
            className="font-display text-3xl font-medium text-ink"
          >
            Past Dispatches
          </h2>

          {sentIssues.length === 0 ? (
            <EmptyArchiveNotice
              code="Correspondence · Empty"
              title="No dispatches issued yet."
              description="Sent newsletter issues composed in the Administrative Dashboard will be archived here."
              adminHref="/admin/newsletter"
              adminLabel="Manage Newsletter"
            />
          ) : (
            <div className="space-y-8">
              {sentIssues.map((issue) => (
                <article
                  key={issue.id}
                  className="border border-rule bg-ground p-6 sm:p-8"
                >
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ornament">
                    {issue.sent_at
                      ? new Date(issue.sent_at).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })
                      : "Issued"}
                  </p>
                  <h3 className="mt-2 font-display text-2xl font-medium text-ink">
                    {issue.subject}
                  </h3>
                  <div className="mt-4 border-t border-rule-subtle pt-4">
                    {renderScholarlyMarkdown(issue.body_markdown).nodes}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
