import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

export interface AuthSessionContext {
  isConfigured: boolean;
  schemaReady: boolean;
  user: { id: string; email: string | null } | null;
  profile: Profile | null;
}

export async function getAuthSessionContext(): Promise<AuthSessionContext> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      isConfigured: false,
      schemaReady: false,
      user: null,
      profile: null,
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    // Lightweight probe to check whether core schema has been migrated
    const { error: probeError } = await supabase
      .from("site_settings")
      .select("id")
      .limit(1);

    return {
      isConfigured: true,
      schemaReady: !probeError,
      user: null,
      profile: null,
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  const schemaMissing =
    profileError?.code === "42P01" ||
    profileError?.code === "PGRST205" ||
    profileError?.message?.includes("does not exist");

  return {
    isConfigured: true,
    schemaReady: !schemaMissing,
    user: { id: user.id, email: user.email ?? null },
    profile: (profile as Profile | null) ?? null,
  };
}

export async function requireAuthenticatedUser(nextPath = "/account") {
  const ctx = await getAuthSessionContext();
  if (!ctx.isConfigured) {
    return ctx;
  }
  if (!ctx.user) {
    redirect(`/auth/sign-in?next=${encodeURIComponent(nextPath)}`);
  }
  return ctx;
}

export async function requireAdminSession() {
  const ctx = await requireAuthenticatedUser("/admin");
  return {
    ...ctx,
    isAdmin: ctx.profile?.role === "admin",
  };
}
