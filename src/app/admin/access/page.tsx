import React from "react";
import { AdminAccessManager } from "@/components/admin/AdminAccessManager";
import { AdminSectionHeader } from "@/components/admin/AdminSectionHeader";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminAccessPage() {
  const supabase = await createSupabaseServerClient();
  let grantsReady = false;
  let approvedEmails: string[] = [];

  if (supabase) {
    const { data, error } = await supabase
      .from("admin_email_grants")
      .select("email")
      .order("email", { ascending: true });

    grantsReady = !error;
    approvedEmails = (data ?? []).map((grant) => grant.email);
  }

  return (
    <div className="space-y-8">
      <AdminSectionHeader
        code="Governance · Account Security"
        title="Access & Security"
        description="Manage your administrator password and approve additional administrator email addresses."
      />
      <AdminAccessManager approvedEmails={approvedEmails} grantsReady={grantsReady} />
    </div>
  );
}
