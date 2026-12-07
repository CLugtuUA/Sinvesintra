import { unstable_cache } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  Category,
  Collection,
  Publication,
  PublicationType,
} from "@/types/database";

export interface EnrichedPublicationSummary {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  abstract: string;
  cover_image_path: string | null;
  access_level: Publication["access_level"];
  reading_time_minutes: number;
  featured: boolean;
  published_at: string | null;
  publication_type: Pick<PublicationType, "id" | "slug" | "name" | "layout_template"> | null;
  categories: Array<Pick<Category, "id" | "slug" | "name">>;
  collections: Array<Pick<Collection, "id" | "slug" | "title">>;
}

export interface PublicationDetailResult {
  publication: Omit<Publication, "content_markdown" | "footnotes" | "bibliography"> & {
    content_markdown: string;
    footnotes: Publication["footnotes"];
    bibliography: Publication["bibliography"];
  };
  publicationType: PublicationType | null;
  categories: Array<Pick<Category, "id" | "slug" | "name">>;
  collections: Array<Pick<Collection, "id" | "slug" | "title">>;
  hasAccess: boolean;
  isBookmarked: boolean;
  readerNotes: Array<{ id: string; anchor_ref: string; body: string; created_at: string }>;
}

export const getArchiveFilterOptions = unstable_cache(
  async (): Promise<{
    categories: Category[];
    types: PublicationType[];
    collections: Collection[];
  }> => {
    try {
      const supabase = createSupabasePublicClient();
      if (!supabase) return { categories: [], types: [], collections: [] };

      const [cats, types, cols] = await Promise.all([
        supabase.from("categories").select("*").order("sort_order").order("name"),
        supabase.from("publication_types").select("*").order("sort_order").order("name"),
        supabase
          .from("collections")
          .select("*")
          .eq("status", "published")
          .order("sort_order")
          .order("title"),
      ]);

      return {
        categories: (cats.data as Category[] | null) ?? [],
        types: (types.data as PublicationType[] | null) ?? [],
        collections: (cols.data as Collection[] | null) ?? [],
      };
    } catch {
      return { categories: [], types: [], collections: [] };
    }
  },
  ["sinvesintra-archive-filters"],
  { revalidate: 60, tags: ["catalog"] }
);

export async function getPublishedPublications(filters?: {
  q?: string;
  categorySlug?: string;
  typeSlug?: string;
  collectionSlug?: string;
  featuredOnly?: boolean;
  limit?: number;
}): Promise<EnrichedPublicationSummary[]> {
  return getCachedPublishedPublications(
    filters?.q ?? "",
    filters?.categorySlug ?? "",
    filters?.typeSlug ?? "",
    filters?.collectionSlug ?? "",
    Boolean(filters?.featuredOnly),
    filters?.limit ?? 0
  );
}

const getCachedPublishedPublications = unstable_cache(
  async (
    q: string,
    categorySlug: string,
    typeSlug: string,
    collectionSlug: string,
    featuredOnly: boolean,
    limit: number
  ): Promise<EnrichedPublicationSummary[]> => {
    try {
      const admin = createSupabaseAdminClient();
      const client = admin ?? createSupabasePublicClient();
      if (!client) return [];

      let typeIdFilter: string | null = null;
      if (typeSlug) {
        const { data: t } = await client
          .from("publication_types")
          .select("id")
          .eq("slug", typeSlug)
          .maybeSingle();
        if (!t) return [];
        typeIdFilter = t.id;
      }

      let categoryPubIds: Set<string> | null = null;
      if (categorySlug) {
        const { data: c } = await client
          .from("categories")
          .select("id")
          .eq("slug", categorySlug)
          .maybeSingle();
        if (!c) return [];
        const { data: links } = await client
          .from("publication_categories")
          .select("publication_id")
          .eq("category_id", c.id);
        categoryPubIds = new Set((links ?? []).map((l) => l.publication_id));
        if (categoryPubIds.size === 0) return [];
      }

      let collectionPubIds: Set<string> | null = null;
      if (collectionSlug) {
        const { data: col } = await client
          .from("collections")
          .select("id")
          .eq("slug", collectionSlug)
          .eq("status", "published")
          .maybeSingle();
        if (!col) return [];
        const { data: items } = await client
          .from("collection_items")
          .select("publication_id")
          .eq("collection_id", col.id);
        collectionPubIds = new Set((items ?? []).map((i) => i.publication_id));
        if (collectionPubIds.size === 0) return [];
      }

      let query = client
        .from("publications")
        .select(
          "id, slug, title, subtitle, abstract, cover_image_path, access_level, reading_time_minutes, featured, published_at, publication_type_id"
        )
        .eq("status", "published")
        .order("published_at", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });

      if (typeIdFilter) {
        query = query.eq("publication_type_id", typeIdFilter);
      }
      if (featuredOnly) {
        query = query.eq("featured", true);
      }
      if (q && q.trim()) {
        query = query.textSearch("search_vector", q.trim(), { type: "websearch" });
      }
      if (limit > 0) {
        query = query.limit(limit);
      }

      const { data: rows, error } = await query;
      if (error || !rows || rows.length === 0) return [];

      const filteredRows = rows.filter((row) => {
        if (categoryPubIds && !categoryPubIds.has(row.id)) return false;
        if (collectionPubIds && !collectionPubIds.has(row.id)) return false;
        return true;
      });

      if (filteredRows.length === 0) return [];

      const pubIds = filteredRows.map((r) => r.id);

      const [typesRes, catLinksRes, colLinksRes] = await Promise.all([
        client.from("publication_types").select("id, slug, name, layout_template"),
        client
          .from("publication_categories")
          .select("publication_id, categories(id, slug, name)")
          .in("publication_id", pubIds),
        client
          .from("collection_items")
          .select("publication_id, collections(id, slug, title, status)")
          .in("publication_id", pubIds),
      ]);

      const typeMap = new Map((typesRes.data ?? []).map((t) => [t.id, t]));

      const catMap = new Map<string, Array<Pick<Category, "id" | "slug" | "name">>>();
      for (const link of catLinksRes.data ?? []) {
        const cat = link.categories as unknown as Pick<Category, "id" | "slug" | "name"> | null;
        if (!cat) continue;
        const list = catMap.get(link.publication_id) ?? [];
        list.push(cat);
        catMap.set(link.publication_id, list);
      }

      const colMap = new Map<string, Array<Pick<Collection, "id" | "slug" | "title">>>();
      for (const link of colLinksRes.data ?? []) {
        const col = link.collections as unknown as
          | (Pick<Collection, "id" | "slug" | "title"> & { status: string })
          | null;
        if (!col || col.status !== "published") continue;
        const list = colMap.get(link.publication_id) ?? [];
        list.push({ id: col.id, slug: col.slug, title: col.title });
        colMap.set(link.publication_id, list);
      }

      return filteredRows.map((r) => ({
        id: r.id,
        slug: r.slug,
        title: r.title,
        subtitle: r.subtitle,
        abstract: r.abstract,
        cover_image_path: r.cover_image_path,
        access_level: r.access_level as Publication["access_level"],
        reading_time_minutes: r.reading_time_minutes,
        featured: r.featured,
        published_at: r.published_at,
        publication_type: r.publication_type_id
          ? ((typeMap.get(r.publication_type_id) as EnrichedPublicationSummary["publication_type"]) ??
            null)
          : null,
        categories: catMap.get(r.id) ?? [],
        collections: colMap.get(r.id) ?? [],
      }));
    } catch {
      return [];
    }
  },
  ["sinvesintra-published-publications"],
  { revalidate: 60, tags: ["catalog"] }
);

export async function getPublicationDetailBySlug(
  slug: string
): Promise<PublicationDetailResult | null> {
  try {
    const supabase = await createSupabaseServerClient();
    const admin = createSupabaseAdminClient();
    const readerClient = admin ?? supabase;
    if (!readerClient) return null;

    const {
      data: { user },
    } = supabase ? await supabase.auth.getUser() : { data: { user: null } };

    let isAdmin = false;
    if (user && supabase) {
      const { data: prof } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();
      isAdmin = prof?.role === "admin";
    }

    const { data: pubData, error } = await readerClient
      .from("publications")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();

    if (error || !pubData) return null;
    const pub = pubData as Publication;

    if (pub.status !== "published" && !isAdmin) {
      return null;
    }

    let hasAccess = false;
    if (isAdmin || pub.access_level === "free") {
      hasAccess = true;
    } else if (pub.access_level === "account" && user) {
      hasAccess = true;
    } else if (pub.access_level === "paid" && user) {
      const { data: ent } = await readerClient
        .from("entitlements")
        .select("id, bookstore_products!inner(linked_publication_id)")
        .eq("user_id", user.id)
        .eq("bookstore_products.linked_publication_id", pub.id)
        .limit(1);
      hasAccess = Boolean(ent && ent.length > 0);
    }

    const [typeRes, catsRes, colsRes, bookmarkRes, notesRes] = await Promise.all([
      pub.publication_type_id
        ? readerClient
            .from("publication_types")
            .select("*")
            .eq("id", pub.publication_type_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      readerClient
        .from("publication_categories")
        .select("categories(id, slug, name)")
        .eq("publication_id", pub.id),
      readerClient
        .from("collection_items")
        .select("collections(id, slug, title, status)")
        .eq("publication_id", pub.id),
      user && supabase
        ? supabase
            .from("bookmarks")
            .select("publication_id")
            .eq("user_id", user.id)
            .eq("publication_id", pub.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      user && supabase
        ? supabase
            .from("reader_notes")
            .select("id, anchor_ref, body, created_at")
            .eq("user_id", user.id)
            .eq("publication_id", pub.id)
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: [] }),
    ]);

    const categories: Array<Pick<Category, "id" | "slug" | "name">> = [];
    for (const row of catsRes.data ?? []) {
      const cat = row.categories as unknown as Pick<Category, "id" | "slug" | "name"> | null;
      if (cat) categories.push(cat);
    }

    const collections: Array<Pick<Collection, "id" | "slug" | "title">> = [];
    for (const row of colsRes.data ?? []) {
      const col = row.collections as unknown as
        | (Pick<Collection, "id" | "slug" | "title"> & { status: string })
        | null;
      if (col && col.status === "published") {
        collections.push({ id: col.id, slug: col.slug, title: col.title });
      }
    }

    return {
      publication: {
        ...pub,
        // Strictly redact gated body/footnotes/bibliography when unauthorized
        content_markdown: hasAccess ? pub.content_markdown : "",
        footnotes: hasAccess ? (pub.footnotes ?? []) : [],
        bibliography: hasAccess ? (pub.bibliography ?? []) : [],
      },
      publicationType: (typeRes.data as PublicationType | null) ?? null,
      categories,
      collections,
      hasAccess,
      isBookmarked: Boolean(bookmarkRes.data),
      readerNotes: (notesRes.data as PublicationDetailResult["readerNotes"]) ?? [],
    };
  } catch {
    return null;
  }
}
