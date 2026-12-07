"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function toggleBookmarkAction(
  publicationId: string,
  slug: string
): Promise<{ ok: boolean; bookmarked?: boolean; error?: string }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "Supabase not configured." };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Sign in to bookmark publications." };

  const { data: existing } = await supabase
    .from("bookmarks")
    .select("publication_id")
    .eq("user_id", user.id)
    .eq("publication_id", publicationId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("bookmarks")
      .delete()
      .eq("user_id", user.id)
      .eq("publication_id", publicationId);
    if (error) return { ok: false, error: error.message };
    revalidatePath(`/publications/${slug}`);
    revalidatePath(`/publications/${slug}/read`);
    revalidatePath("/account");
    return { ok: true, bookmarked: false };
  }

  const { error } = await supabase
    .from("bookmarks")
    .insert({ user_id: user.id, publication_id: publicationId });
  if (error) return { ok: false, error: error.message };

  revalidatePath(`/publications/${slug}`);
  revalidatePath(`/publications/${slug}/read`);
  revalidatePath("/account");
  return { ok: true, bookmarked: true };
}

export async function createReaderNoteAction(
  publicationId: string,
  slug: string,
  anchorRef: string,
  body: string
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "Supabase not configured." };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Sign in to record margin notes." };

  const trimmed = body.trim();
  if (!trimmed) return { ok: false, error: "Note text cannot be empty." };

  const { error } = await supabase.from("reader_notes").insert({
    user_id: user.id,
    publication_id: publicationId,
    anchor_ref: anchorRef.trim().slice(0, 120),
    body: trimmed.slice(0, 4000),
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath(`/publications/${slug}`);
  revalidatePath("/account");
  return { ok: true };
}

export async function deleteReaderNoteAction(
  noteId: string,
  slug: string
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "Supabase not configured." };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Authentication required." };

  const { error } = await supabase
    .from("reader_notes")
    .delete()
    .eq("id", noteId)
    .eq("user_id", user.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath(`/publications/${slug}`);
  revalidatePath("/account");
  return { ok: true };
}
