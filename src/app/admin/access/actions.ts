"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AdminAccessActionResult<T = null> =
  | { ok: true; data: T; message?: string }
  | { ok: false; error: string };

const passwordSchema = z
  .object({
    password: z.string().min(12, "Use at least 12 characters.").max(128),
    confirmation: z.string(),
  })
  .refine((value) => value.password === value.confirmation, {
    message: "The password entries do not match.",
    path: ["confirmation"],
  });

const adminEmailSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(254),
});

const profileSchema = z.object({
  displayName: z.string().trim().min(1, "Enter a display name.").max(80),
});

async function getAdminSession() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { supabase: null, error: "Supabase is not configured." };
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return { supabase: null, error: "Authentication required." };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || profile?.role !== "admin") {
    return { supabase: null, error: "Administrator privileges required." };
  }

  return { supabase, error: null };
}

export async function updateAdminProfileAction(
  payload: unknown
): Promise<AdminAccessActionResult<{ displayName: string }>> {
  const auth = await getAdminSession();
  if (auth.error || !auth.supabase) {
    return { ok: false, error: auth.error ?? "Authentication required." };
  }

  const parsed = profileSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Enter a valid display name.",
    };
  }

  const { data: userData } = await auth.supabase.auth.getUser();
  if (!userData.user) {
    return { ok: false, error: "Authentication required." };
  }

  const { error } = await auth.supabase
    .from("profiles")
    .update({ display_name: parsed.data.displayName })
    .eq("id", userData.user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/admin", "layout");
  return {
    ok: true,
    data: { displayName: parsed.data.displayName },
    message: "Administrator profile updated.",
  };
}

export async function updateAdminPasswordAction(
  payload: unknown
): Promise<AdminAccessActionResult> {
  const auth = await getAdminSession();
  if (auth.error || !auth.supabase) {
    return { ok: false, error: auth.error ?? "Authentication required." };
  }

  const parsed = passwordSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Enter a valid password.",
    };
  }

  const { error } = await auth.supabase.auth.updateUser({
    password: parsed.data.password,
  });
  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true, data: null, message: "Your admin password has been saved." };
}

export async function grantAdminAccessAction(
  payload: unknown
): Promise<AdminAccessActionResult<{ email: string; accountExists: boolean }>> {
  const auth = await getAdminSession();
  if (auth.error || !auth.supabase) {
    return { ok: false, error: auth.error ?? "Authentication required." };
  }

  const parsed = adminEmailSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Enter a valid email address.",
    };
  }

  const email = parsed.data.email.toLowerCase();
  const { data: accountExists, error } = await auth.supabase.rpc(
    "grant_admin_access",
    { target_email: email }
  );
  if (error) {
    return { ok: false, error: error.message };
  }

  return {
    ok: true,
    data: { email, accountExists: Boolean(accountExists) },
    message: accountExists
      ? `Admin access granted to ${email}.`
      : `${email} is approved and will receive admin access after creating an account.`,
  };
}
