import React from "react";
import { AdminSectionHeader } from "@/components/admin/AdminSectionHeader";
import { NewsletterManager } from "@/components/admin/NewsletterManager";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminNewsletterPage() {
  const supabase = await createSupabaseServerClient();

  let subscribers: Array<{
    id: string;
    email: string;
    status: "pending" | "subscribed" | "unsubscribed";
    source: string;
    created_at: string;
  }> = [];

  let issues: Array<{
    id: string;
    subject: string;
    body_markdown: string;
    status: "draft" | "sent";
    sent_at: string | null;
  }> = [];

  if (supabase) {
    const [subRes, issueRes] = await Promise.all([
      supabase
        .from("newsletter_subscribers")
        .select("id, email, status, source, created_at")
        .order("created_at", { ascending: false }),
      supabase
        .from("newsletter_issues")
        .select("id, subject, body_markdown, status, sent_at")
        .order("created_at", { ascending: false }),
    ]);

    subscribers = (subRes.data as typeof subscribers | null) ?? [];
    issues = (issueRes.data as typeof issues | null) ?? [];
  }

  return (
    <div className="space-y-8">
      <AdminSectionHeader
        code="Correspondence · Newsletter"
        title="Subscribers &amp; Dispatches"
        description="Manage enrolled readers, export subscriber lists, and compose correspondence dispatches archived publicly on /newsletter."
      />
      <NewsletterManager
        initialSubscribers={subscribers}
        initialIssues={issues}
      />
    </div>
  );
}
