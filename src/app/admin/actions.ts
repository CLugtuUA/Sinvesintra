"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { estimateReadingTimeMinutes } from "@/lib/editorial/markdown";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { bookstoreProductSchema } from "@/lib/validators/bookstore";
import {
  sceneModelSchema,
  visualSeriesSchema,
  visualWorkSchema,
} from "@/lib/validators/media";
import { publicationSchema } from "@/lib/validators/publication";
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
    return { error: "Authentication required." as const, supabase: null, userId: null };
  }

  const { data: profile, error: profileErr } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileErr || profile?.role !== "admin") {
    return { error: "Administrator privileges required." as const, supabase: null, userId: null };
  }

  return { error: null, supabase, userId: user.id };
}

export async function moderateReaderFeedbackAction(
  payload: unknown
): Promise<ActionResult<{ id: string }>> {
  const auth = await requireAdminClient();
  if (auth.error || !auth.supabase || !auth.userId) {
    return { ok: false, error: auth.error ?? "Unauthorized" };
  }

  const parsed = z
    .object({
      id: z.string().uuid(),
      status: z.enum(["approved", "rejected"]),
    })
    .safeParse(payload);

  if (!parsed.success) {
    return { ok: false, error: "Invalid feedback moderation request." };
  }

  const { data, error } = await auth.supabase
    .from("reader_feedback")
    .update({
      status: parsed.data.status,
      moderated_at: new Date().toISOString(),
      moderated_by: auth.userId,
    })
    .eq("id", parsed.data.id)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Feedback entry was not found." };
  }

  revalidateTag("reader-feedback", "max");
  revalidatePath("/");
  revalidatePath("/admin/feedback");
  return {
    ok: true,
    data: { id: data.id },
    message: parsed.data.status === "approved" ? "Feedback approved." : "Feedback rejected.",
  };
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

  revalidateTag("catalog", "max");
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

  revalidateTag("catalog", "max");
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

  revalidateTag("catalog", "max");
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

  revalidateTag("catalog", "max");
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

  revalidateTag("catalog", "max");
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

  revalidateTag("catalog", "max");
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

  revalidateTag("site-config", "max");
  revalidatePath("/", "layout");
  revalidatePath("/admin/appearance");
  return { ok: true, data: null, message: "Site texts, elements, and appearance defaults saved." };
}

// ---------------------------------------------------------------------------
// Publications
// ---------------------------------------------------------------------------
export async function upsertPublicationAction(
  payload: unknown
): Promise<ActionResult<{ id: string }>> {
  const auth = await requireAdminClient();
  if (auth.error || !auth.supabase || !auth.userId) {
    return { ok: false, error: auth.error ?? "Unauthorized" };
  }

  const parsed = publicationSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid publication" };
  }

  const { id, category_ids, collection_ids, ...fields } = parsed.data;
  const readingTime =
    fields.reading_time_minutes ?? estimateReadingTimeMinutes(fields.content_markdown);

  let publishedAt: string | null = null;
  if (fields.status === "published") {
    if (id) {
      const { data: existing } = await auth.supabase
        .from("publications")
        .select("published_at")
        .eq("id", id)
        .maybeSingle();
      publishedAt = existing?.published_at ?? new Date().toISOString();
    } else {
      publishedAt = new Date().toISOString();
    }
  }

  const record = {
    title: fields.title,
    slug: fields.slug,
    subtitle: fields.subtitle,
    abstract: fields.abstract,
    content_markdown: fields.content_markdown,
    footnotes: fields.footnotes,
    bibliography: fields.bibliography,
    custom_fields: fields.custom_fields,
    publication_type_id: fields.publication_type_id || null,
    cover_image_path: fields.cover_image_path || null,
    status: fields.status,
    access_level: fields.access_level,
    reading_time_minutes: readingTime,
    featured: fields.featured,
    author_id: auth.userId,
    published_at: publishedAt,
  };

  const query = id
    ? auth.supabase.from("publications").update(record).eq("id", id).select("id").single()
    : auth.supabase.from("publications").insert(record).select("id").single();

  const { data: savedPub, error: pubError } = await query;
  if (pubError || !savedPub) {
    return { ok: false, error: pubError?.message ?? "Failed to save publication." };
  }

  // Sync categories
  await auth.supabase
    .from("publication_categories")
    .delete()
    .eq("publication_id", savedPub.id);

  if (category_ids.length > 0) {
    const { error: catErr } = await auth.supabase
      .from("publication_categories")
      .insert(
        category_ids.map((category_id) => ({
          publication_id: savedPub.id,
          category_id,
        }))
      );
    if (catErr) return { ok: false, error: catErr.message };
  }

  // Sync collections
  await auth.supabase
    .from("collection_items")
    .delete()
    .eq("publication_id", savedPub.id);

  if (collection_ids.length > 0) {
    const { error: colErr } = await auth.supabase.from("collection_items").insert(
      collection_ids.map((collection_id, index) => ({
        collection_id,
        publication_id: savedPub.id,
        sort_order: index,
      }))
    );
    if (colErr) return { ok: false, error: colErr.message };
  }

  revalidateTag("catalog", "max");
  revalidatePath("/");
  revalidatePath("/archive");
  revalidatePath("/collections");
  revalidatePath("/admin");
  revalidatePath("/admin/publications");
  revalidatePath(`/publications/${fields.slug}`);
  revalidatePath(`/publications/${fields.slug}/read`);

  return {
    ok: true,
    data: { id: savedPub.id },
    message: id ? "Publication updated." : "Publication created.",
  };
}

export async function deletePublicationAction(id: string): Promise<ActionResult> {
  const auth = await requireAdminClient();
  if (auth.error || !auth.supabase) {
    return { ok: false, error: auth.error ?? "Unauthorized" };
  }

  const { error } = await auth.supabase.from("publications").delete().eq("id", id);
  if (error) {
    return { ok: false, error: error.message };
  }

  revalidateTag("catalog", "max");
  revalidatePath("/");
  revalidatePath("/archive");
  revalidatePath("/collections");
  revalidatePath("/admin");
  revalidatePath("/admin/publications");
  return { ok: true, data: null, message: "Publication deleted." };
}

// ---------------------------------------------------------------------------
// Visual Archive: Series & Works
// ---------------------------------------------------------------------------
export async function upsertVisualSeriesAction(
  payload: unknown
): Promise<ActionResult<{ id: string }>> {
  const auth = await requireAdminClient();
  if (auth.error || !auth.supabase) {
    return { ok: false, error: auth.error ?? "Unauthorized" };
  }

  const parsed = visualSeriesSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid visual series" };
  }

  const { id, ...fields } = parsed.data;
  const query = id
    ? auth.supabase.from("visual_series").update(fields).eq("id", id).select("id").single()
    : auth.supabase.from("visual_series").insert(fields).select("id").single();

  const { data, error } = await query;
  if (error || !data) {
    return { ok: false, error: error?.message ?? "Failed to save series." };
  }

  revalidatePath("/visual-archive");
  revalidatePath("/admin/visual-archive");
  return {
    ok: true,
    data: { id: data.id },
    message: id ? "Visual series updated." : "Visual series created.",
  };
}

export async function deleteVisualSeriesAction(id: string): Promise<ActionResult> {
  const auth = await requireAdminClient();
  if (auth.error || !auth.supabase) {
    return { ok: false, error: auth.error ?? "Unauthorized" };
  }

  const { error } = await auth.supabase.from("visual_series").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/visual-archive");
  revalidatePath("/admin/visual-archive");
  return { ok: true, data: null, message: "Visual series deleted." };
}

export async function upsertVisualWorkAction(
  payload: unknown
): Promise<ActionResult<{ id: string }>> {
  const auth = await requireAdminClient();
  if (auth.error || !auth.supabase) {
    return { ok: false, error: auth.error ?? "Unauthorized" };
  }

  const parsed = visualWorkSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid visual work" };
  }

  const { data, error } = await auth.supabase.rpc("save_visual_work", {
    p_id: parsed.data.id ?? null,
    p_title: parsed.data.title,
    p_slug: parsed.data.slug,
    p_series_id: parsed.data.series_id || null,
    p_media_type: parsed.data.media_type,
    p_medium: parsed.data.medium,
    p_year_label: parsed.data.year_label,
    p_dimensions: parsed.data.dimensions,
    p_image_path: parsed.data.image_path || null,
    p_video_path: parsed.data.video_path || null,
    p_video_price_cents: parsed.data.video_price_cents,
    p_video_currency: parsed.data.video_currency,
    p_caption: parsed.data.caption,
    p_linked_publication_id: parsed.data.linked_publication_id || null,
    p_status: parsed.data.status,
    p_sort_order: parsed.data.sort_order,
  });

  if (error || !data?.[0]?.id) {
    return { ok: false, error: error?.message ?? "Failed to save visual work." };
  }

  revalidateTag("catalog", "max");
  revalidatePath("/");
  revalidatePath("/visual-archive");
  revalidatePath("/admin");
  revalidatePath("/admin/visual-archive");
  revalidatePath(`/visual-archive/${parsed.data.slug}`);
  revalidatePath(`/bookstore/${parsed.data.slug}`);
  return {
    ok: true,
    data: { id: data[0].id },
    message: parsed.data.id ? "Visual work updated." : "Visual work cataloged.",
  };
}

export async function deleteVisualWorkAction(id: string): Promise<ActionResult> {
  const auth = await requireAdminClient();
  if (auth.error || !auth.supabase) {
    return { ok: false, error: auth.error ?? "Unauthorized" };
  }

  const { error } = await auth.supabase.rpc("delete_visual_work", { p_id: id });
  if (error) return { ok: false, error: error.message };

  revalidateTag("catalog", "max");
  revalidatePath("/");
  revalidatePath("/visual-archive");
  revalidatePath("/admin");
  revalidatePath("/admin/visual-archive");
  return { ok: true, data: null, message: "Visual work removed." };
}

// ---------------------------------------------------------------------------
// 3D Experience Scene Models
// ---------------------------------------------------------------------------
export async function upsertSceneModelAction(
  payload: unknown
): Promise<ActionResult<{ id: string }>> {
  const auth = await requireAdminClient();
  if (auth.error || !auth.supabase) {
    return { ok: false, error: auth.error ?? "Unauthorized" };
  }

  const parsed = sceneModelSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid 3D scene" };
  }

  const { id, ...fields } = parsed.data;
  if (fields.source_type === "uploaded_glb" && !fields.model_storage_path) {
    return {
      ok: false,
      error: "Upload or specify a .glb/.gltf model path for uploaded_glb scenes.",
    };
  }

  const record = {
    ...fields,
    model_storage_path: fields.model_storage_path || null,
  };

  const query = id
    ? auth.supabase.from("scene_models").update(record).eq("id", id).select("id").single()
    : auth.supabase.from("scene_models").insert(record).select("id").single();

  const { data, error } = await query;
  if (error || !data) {
    return { ok: false, error: error?.message ?? "Failed to save 3D scene." };
  }

  revalidateTag("catalog", "max");
  revalidatePath("/experience");
  revalidatePath("/admin/3d-scenes");
  return {
    ok: true,
    data: { id: data.id },
    message: id ? "3D exhibition scene updated." : "3D exhibition scene created.",
  };
}

export async function deleteSceneModelAction(id: string): Promise<ActionResult> {
  const auth = await requireAdminClient();
  if (auth.error || !auth.supabase) {
    return { ok: false, error: auth.error ?? "Unauthorized" };
  }

  const { error } = await auth.supabase.from("scene_models").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidateTag("catalog", "max");
  revalidatePath("/experience");
  revalidatePath("/admin/3d-scenes");
  return { ok: true, data: null, message: "3D exhibition scene removed." };
}

// ---------------------------------------------------------------------------
// Digital Bookstore Products
// ---------------------------------------------------------------------------
export async function upsertBookstoreProductAction(
  payload: unknown
): Promise<ActionResult<{ id: string }>> {
  const auth = await requireAdminClient();
  if (auth.error || !auth.supabase) {
    return { ok: false, error: auth.error ?? "Unauthorized" };
  }

  const parsed = bookstoreProductSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid product" };
  }

  const { id, ...fields } = parsed.data;
  const record = {
    ...fields,
    asset_storage_path: fields.asset_storage_path || null,
    preview_image_path: fields.preview_image_path || null,
    linked_publication_id: fields.linked_publication_id || null,
    linked_collection_id: fields.linked_collection_id || null,
  };

  const query = id
    ? auth.supabase
        .from("bookstore_products")
        .update(record)
        .eq("id", id)
        .select("id")
        .single()
    : auth.supabase.from("bookstore_products").insert(record).select("id").single();

  const { data, error } = await query;
  if (error || !data) {
    return { ok: false, error: error?.message ?? "Failed to save edition." };
  }

  revalidateTag("catalog", "max");
  revalidatePath("/bookstore");
  revalidatePath(`/bookstore/${fields.slug}`);
  revalidatePath("/admin");
  revalidatePath("/admin/bookstore");

  return {
    ok: true,
    data: { id: data.id },
    message: id ? "Digital edition updated." : "Digital edition listed.",
  };
}

export async function deleteBookstoreProductAction(id: string): Promise<ActionResult> {
  const auth = await requireAdminClient();
  if (auth.error || !auth.supabase) {
    return { ok: false, error: auth.error ?? "Unauthorized" };
  }

  const { error } = await auth.supabase.from("bookstore_products").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidateTag("catalog", "max");
  revalidatePath("/bookstore");
  revalidatePath("/admin");
  revalidatePath("/admin/bookstore");
  return { ok: true, data: null, message: "Digital edition removed." };
}

// ---------------------------------------------------------------------------
// Newsletter Issues & Subscribers
// ---------------------------------------------------------------------------
export async function upsertNewsletterIssueAction(payload: {
  id?: string;
  subject: string;
  body_markdown: string;
  status: "draft" | "sent";
}): Promise<ActionResult<{ id: string }>> {
  const auth = await requireAdminClient();
  if (auth.error || !auth.supabase) {
    return { ok: false, error: auth.error ?? "Unauthorized" };
  }

  const subject = payload.subject?.trim();
  if (!subject) {
    return { ok: false, error: "Dispatch subject is required." };
  }

  const record = {
    subject: subject.slice(0, 240),
    body_markdown: payload.body_markdown ?? "",
    status: payload.status === "sent" ? "sent" : "draft",
    sent_at: payload.status === "sent" ? new Date().toISOString() : null,
  };

  const query = payload.id
    ? auth.supabase
        .from("newsletter_issues")
        .update(record)
        .eq("id", payload.id)
        .select("id")
        .single()
    : auth.supabase.from("newsletter_issues").insert(record).select("id").single();

  const { data, error } = await query;
  if (error || !data) {
    return { ok: false, error: error?.message ?? "Failed to save dispatch." };
  }

  revalidateTag("catalog", "max");
  revalidatePath("/newsletter");
  revalidatePath("/admin/newsletter");
  return {
    ok: true,
    data: { id: data.id },
    message:
      record.status === "sent"
        ? "Dispatch archived and marked sent."
        : "Dispatch draft saved.",
  };
}

export async function deleteNewsletterIssueAction(id: string): Promise<ActionResult> {
  const auth = await requireAdminClient();
  if (auth.error || !auth.supabase) {
    return { ok: false, error: auth.error ?? "Unauthorized" };
  }

  const { error } = await auth.supabase.from("newsletter_issues").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidateTag("catalog", "max");
  revalidatePath("/newsletter");
  revalidatePath("/admin/newsletter");
  return { ok: true, data: null, message: "Dispatch removed." };
}

export async function updateSubscriberStatusAction(
  id: string,
  status: "subscribed" | "unsubscribed"
): Promise<ActionResult> {
  const auth = await requireAdminClient();
  if (auth.error || !auth.supabase) {
    return { ok: false, error: auth.error ?? "Unauthorized" };
  }

  const { error } = await auth.supabase
    .from("newsletter_subscribers")
    .update({ status })
    .eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin/newsletter");
  return { ok: true, data: null, message: "Subscriber status updated." };
}
