import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

export interface AuthSessionContext {
  isConfigured: boolean;
  schemaReady: boolean;
  user: { id: string; email: string | null } | null;
  profile: Profile | null;
  isAdmin: boolean;
}

export function isAllowedAdminEmail(email: string | null | undefined): boolean {
  const configured = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  if (!configured) return true;
  return (email ?? "").trim().toLowerCase() === configured;
}

export async function hasSupabaseAuthCookie(): Promise<boolean> {
  try {
    const store = await cookies();
    return store
      .getAll()
      .some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));
  } catch {
    return false;
  }
}

export async function getAuthSessionContext(options?: {
  probeSchema?: boolean;
  skipIfNoCookie?: boolean;
}): Promise<AuthSessionContext> {
  if (options?.skipIfNoCookie) {
    const hasCookie = await hasSupabaseAuthCookie();
    if (!hasCookie) {
      return {
        isConfigured: true,
        schemaReady: true,
        user: null,
        profile: null,
        isAdmin: false,
      };
    }
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      isConfigured: false,
      schemaReady: false,
      user: null,
      profile: null,
      isAdmin: false,
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    if (options?.probeSchema) {
      const { error: probeError } = await supabase
        .from("site_settings")
        .select("id")
        .limit(1);

      return {
        isConfigured: true,
        schemaReady: !probeError,
        user: null,
        profile: null,
        isAdmin: false,
      };
    }

    return {
      isConfigured: true,
      schemaReady: true,
      user: null,
      profile: null,
      isAdmin: false,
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
    profileError?.code === "42501" ||
    profileError?.message?.includes("does not exist");

  const typedProfile = (profile as Profile | null) ?? null;
  const isAdmin =
    typedProfile?.role === "admin" && isAllowedAdminEmail(user.email ?? null);

  return {
    isConfigured: true,
    schemaReady: !schemaMissing,
    user: { id: user.id, email: user.email ?? null },
    profile: typedProfile,
    isAdmin,
  };
}

export async function requireAuthenticatedUser(nextPath = "/account") {
  const ctx = await getAuthSessionContext({ probeSchema: true });
  if (!ctx.isConfigured) {
    return ctx;
  }
  if (!ctx.user) {
    redirect(`/auth/sign-in?next=${encodeURIComponent(nextPath)}`);
  }
  return ctx;
}

export async function requireAdminSession() {
  return requireAuthenticatedUser("/admin");
}
