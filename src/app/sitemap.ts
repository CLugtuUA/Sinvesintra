import type { MetadataRoute } from "next";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(
    /\/+$/,
    ""
  );

  const staticRoutes = [
    "",
    "/archive",
    "/collections",
    "/visual-archive",
    "/experience",
    "/bookstore",
    "/newsletter",
  ].map((route) => ({
    url: `${siteUrl}${route}`,
    changeFrequency: "weekly" as const,
  }));

  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return staticRoutes;

    const [pubs, cols, cats, types, prods, films] = await Promise.all([
      supabase.from("publications").select("slug, updated_at").eq("status", "published"),
      supabase.from("collections").select("slug, updated_at").eq("status", "published"),
      supabase.from("categories").select("slug, updated_at"),
      supabase.from("publication_types").select("slug, updated_at"),
      supabase
        .from("bookstore_products")
        .select("slug, updated_at")
        .eq("status", "published")
        .neq("product_type", "video"),
      supabase
        .from("visual_works")
        .select("slug, updated_at")
        .eq("status", "published")
        .eq("media_type", "video"),
    ]);
    if (films.error) {
      throw new Error(`Unable to load films for sitemap: ${films.error.message}`);
    }

    const dynamicEntries: MetadataRoute.Sitemap = [
      ...(pubs.data ?? []).map((p) => ({
        url: `${siteUrl}/publications/${p.slug}`,
        lastModified: p.updated_at,
      })),
      ...(cols.data ?? []).map((c) => ({
        url: `${siteUrl}/collections/${c.slug}`,
        lastModified: c.updated_at,
      })),
      ...(cats.data ?? []).map((c) => ({
        url: `${siteUrl}/categories/${c.slug}`,
        lastModified: c.updated_at,
      })),
      ...(types.data ?? []).map((t) => ({
        url: `${siteUrl}/types/${t.slug}`,
        lastModified: t.updated_at,
      })),
      ...(prods.data ?? []).map((p) => ({
        url: `${siteUrl}/bookstore/${p.slug}`,
        lastModified: p.updated_at,
      })),
      ...(films.data ?? []).map((film) => ({
        url: `${siteUrl}/visual-archive/${film.slug}`,
        lastModified: film.updated_at,
      })),
    ];

    return [...staticRoutes, ...dynamicEntries];
  } catch (error) {
    console.error("Unable to generate dynamic sitemap entries.", error);
    return staticRoutes;
  }
}
