"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  categorySchema,
  collectionSchema,
  publicationTypeSchema,
  siteSettingsSchema,
} from "@/lib/validators/taxonomy";

export type ActionResult<T = null> =
  | { ok: true; data: T; message?: string }
  | { ok: false; error: string };

async function requireAdminClient() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { error: "Supabase is not configured." as const, supabase: null };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required." as const, supabase: null };
  }

  const { data: profile, error: profileErr } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileErr || profile?.role !== "admin") {
    return { error: "Administrator privileges required." as const, supabase: null };
  }

  return { error: null, supabase };
}

// ---------------------------------------------------------------------------
// Publication Types
// ---------------------------------------------------------------------------
export async function upsertPublicationTypeAction(
  payload: unknown
): Promise<ActionResult<{ id: string }>> {
  const auth = await requireAdminClient();
  if (auth.error || !auth.supabase) {
    return { ok: false, error: auth.error ?? "Unauthorized" };
  }

  const parsed = publicationTypeSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid publication type" };
  }

  const { id, ...fields } = parsed.data;
  const query = id
    ? auth.supabase
        .from("publication_types")
        .update(fields)
        .eq("id", id)
        .select("id")
        .single()
    : auth.supabase.from("publication_types").insert(fields).select("id").single();

  const { data, error } = await query;
  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/types");
  revalidatePath("/archive");
  revalidatePath(`/types/${fields.slug}`);

  return {
    ok: true,
    data: { id: data.id },
    message: id ? "Publication type updated." : "Publication type created.",
  };
}

export async function deletePublicationTypeAction(id: string): Promise<ActionResult> {
  const auth = await requireAdminClient();
  if (auth.error || !auth.supabase) {
    return { ok: false, error: auth.error ?? "Unauthorized" };
  }

  const { error } = await auth.supabase.from("publication_types").delete().eq("id", id);
  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/types");
  revalidatePath("/archive");
  return { ok: true, data: null, message: "Publication type removed." };
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------
export async function upsertCategoryAction(
  payload: unknown
): Promise<ActionResult<{ id: string }>> {
  const auth = await requireAdminClient();
  if (auth.error || !auth.supabase) {
    return { ok: false, error: auth.error ?? "Unauthorized" };
  }

  const parsed = categorySchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid category" };
  }

  const { id, ...fields } = parsed.data;
  if (id && fields.parent_id === id) {
    return { ok: false, error: "A category cannot be its own parent." };
  }

  const record = {
    ...fields,
    parent_id: fields.parent_id || null,
  };

  const query = id
    ? auth.supabase.from("categories").update(record).eq("id", id).select("id").single()
    : auth.supabase.from("categories").insert(record).select("id").single();

  const { data, error } = await query;
  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/categories");
  revalidatePath("/archive");
  revalidatePath(`/categories/${fields.slug}`);

  return {
    ok: true,
    data: { id: data.id },
    message: id ? "Category updated." : "Category created.",
  };
}

export async function deleteCategoryAction(id: string): Promise<ActionResult> {
  const auth = await requireAdminClient();
  if (auth.error || !auth.supabase) {
    return { ok: false, error: auth.error ?? "Unauthorized" };
  }

  const { error } = await auth.supabase.from("categories").delete().eq("id", id);
  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/categories");
  revalidatePath("/archive");
  return { ok: true, data: null, message: "Category removed." };
}

// ---------------------------------------------------------------------------
// Collections
// ---------------------------------------------------------------------------
export async function upsertCollectionAction(
  payload: unknown
): Promise<ActionResult<{ id: string }>> {
  const auth = await requireAdminClient();
  if (auth.error || !auth.supabase) {
    return { ok: false, error: auth.error ?? "Unauthorized" };
  }

  const parsed = collectionSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid collection" };
  }

  const { id, ...fields } = parsed.data;
  const record = {
    ...fields,
    cover_image_path: fields.cover_image_path || null,
    published_at: fields.status === "published" ? new Date().toISOString() : null,
  };

  const query = id
    ? auth.supabase.from("collections").update(record).eq("id", id).select("id").single()
    : auth.supabase.from("collections").insert(record).select("id").single();

  const { data, error } = await query;
  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/collections");
  revalidatePath("/collections");
  revalidatePath(`/collections/${fields.slug}`);

  return {
    ok: true,
    data: { id: data.id },
    message: id ? "Collection updated." : "Collection created.",
  };
}

export async function deleteCollectionAction(id: string): Promise<ActionResult> {
  const auth = await requireAdminClient();
  if (auth.error || !auth.supabase) {
    return { ok: false, error: auth.error ?? "Unauthorized" };
  }

  const { error } = await auth.supabase.from("collections").delete().eq("id", id);
  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/collections");
  revalidatePath("/collections");
  return { ok: true, data: null, message: "Collection removed." };
}

// ---------------------------------------------------------------------------
// Site Appearance & Homepage Settings
// ---------------------------------------------------------------------------
export async function updateSiteSettingsAction(
  payload: unknown
): Promise<ActionResult> {
  const auth = await requireAdminClient();
  if (auth.error || !auth.supabase) {
    return { ok: false, error: auth.error ?? "Unauthorized" };
  }

  const parsed = siteSettingsSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid settings" };
  }

  const { error } = await auth.supabase
    .from("site_settings")
    .upsert({ id: 1, ...parsed.data }, { onConflict: "id" });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/admin/appearance");
  return { ok: true, data: null, message: "Site defaults saved." };
}
