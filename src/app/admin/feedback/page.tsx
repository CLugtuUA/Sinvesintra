import React from "react";
import { AdminSectionHeader } from "@/components/admin/AdminSectionHeader";
import {
  ReaderFeedbackManager,
  type ModeratedFeedbackEntry,
} from "@/components/admin/ReaderFeedbackManager";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminFeedbackPage() {
  const supabase = await createSupabaseServerClient();
  let migrationReady = false;
  let entries: ModeratedFeedbackEntry[] = [];

  if (supabase) {
    const { data, error } = await supabase
      .from("reader_feedback")
      .select("id, display_name, message, status, created_at")
      .order("created_at", { ascending: false });

    migrationReady = !error;
    entries = (data ?? []) as ModeratedFeedbackEntry[];
  }

  return (
    <div className="space-y-8">
      <AdminSectionHeader
        code="Reader Relations · Moderation"
        title="Reader Feedback"
        description="Review notes submitted by readers and visitors. Only approved feedback is published on the homepage."
      />
      <ReaderFeedbackManager
        initialEntries={entries}
        migrationReady={migrationReady}
      />
    </div>
  );
}
