import { unstable_cache } from "next/cache";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import type { EnvironmentMode } from "@/lib/theme/tokens";
import type { Category } from "@/types/database";

export interface SiteCopyConfig {
  // Masthead & Navigation
  top_bar_label: string;
  top_bar_mobile_label: string;
  masthead_kicker: string;
  masthead_title: string;
  nav_archive: string;
  nav_collections: string;
  nav_visual_archive: string;
  nav_experience: string;
  nav_bookstore: string;
  nav_newsletter: string;

  // Homepage Prospectus & Registry
  prospectus_kicker: string;
  prospectus_heading: string;
  prospectus_summary: string;
  primary_cta_label: string;
  secondary_cta_label: string;
  registry_title: string;
  registry_note: string;
  empty_archive_code: string;
  empty_archive_title: string;
  empty_archive_description: string;
  divisions_kicker: string;
  divisions_heading: string;
  divisions_subtext: string;

  // Division Cards & Section Pages
  div_archive_title: string;
  div_archive_summary: string;
  div_collections_title: string;
  div_collections_summary: string;
  div_visual_title: string;
  div_visual_summary: string;
  div_experience_title: string;
  div_experience_summary: string;
  div_bookstore_title: string;
  div_bookstore_summary: string;
  div_newsletter_title: string;
  div_newsletter_summary: string;

  // Colophon Footer
  colophon_kicker: string;
  colophon_title: string;
  colophon_description: string;
  colophon_footnote_left: string;
  colophon_footnote_right: string;
}

export const DEFAULT_SITE_COPY: SiteCopyConfig = {
  top_bar_label: "Independent Publication Platform",
  top_bar_mobile_label: "Sinvesintra",
  masthead_kicker: "Folio & Monograph Press",
  masthead_title: "Analytical Musings of Sinvesintra",
  nav_archive: "Archive",
  nav_collections: "Collections",
  nav_visual_archive: "Visual Archive",
  nav_experience: "3D Exhibition",
  nav_bookstore: "Bookstore",
  nav_newsletter: "Newsletter",

  prospectus_kicker: "Folio I · Editorial Prospectus",
  prospectus_heading:
    "Philosophy, psychology, metaphysics, esoteric studies, and visual inquiry.",
  prospectus_summary:
    "Analytical Musings of Sinvesintra is structured as an independent scholarly archive and reading chamber. Every publication, taxonomy, collection, visual plate, and edition is governed directly through its administrative catalog.",
  primary_cta_label: "Inspect Archive",
  secondary_cta_label: "Enter 3D Exhibition",
  registry_title: "Archive Registry",
  registry_note:
    "All catalog totals reflect live database records governed through the administrative pressroom.",
  empty_archive_code: "Catalog Status · Empty",
  empty_archive_title: "The publication archive awaits its inaugural entry.",
  empty_archive_description:
    "No essays, monographs, categories, or collections have been published yet. Use the Administrative Dashboard to define publication types, categories, collections, and editions.",
  divisions_kicker: "System Architecture",
  divisions_heading: "Platform Divisions",
  divisions_subtext:
    "Choose Obsidian, Aureate, Petrol, Oxblood, or Malachite from the appearance controls.",

  div_archive_title: "Writing Archive",
  div_archive_summary:
    "Database-indexed essays, monographs, and treatises organized by dynamic categories and custom publication types.",
  div_collections_title: "Collections",
  div_collections_summary:
    "Curated multi-work volumes and thematic series assembled and sequenced in the administrative pressroom.",
  div_visual_title: "Visual Archive",
  div_visual_summary:
    "Archival plates, diagrams, and speculative artworks cataloged with provenance and medium records.",
  div_experience_title: "3D Exhibition",
  div_experience_summary:
    "Interactive 3D exhibition featuring Becoming Whole, Dimension, Quaternios, and Groups alongside the Polyhedral Armillary and custom .glb/.gltf models.",
  div_bookstore_title: "Digital Bookstore",
  div_bookstore_summary:
    "Complete digital editions and monographs fulfilled through PayPal with authenticated signed downloads.",
  div_newsletter_title: "Newsletter",
  div_newsletter_summary:
    "Periodic dispatches announcing newly cataloged publications, visual plates, and archival releases.",

  colophon_kicker: "Colophon",
  colophon_title: "Analytical Musings of Sinvesintra",
  colophon_description:
    "An independent intellectual publishing platform dedicated to philosophy, psychology, metaphysics, esoteric studies, interdisciplinary research, and visual exploration.",
  colophon_footnote_left: "Analytical Musings of Sinvesintra",
  colophon_footnote_right: "Database-Driven Archival Edition",
};

export interface CachedSiteConfig {
  defaultEnvironment: EnvironmentMode;
  defaultTokens: Record<string, string>;
  copy: SiteCopyConfig;
}

export interface ReaderFeedbackEntry {
  id: string;
  display_name: string;
  message: string;
  created_at: string;
}

export function mergeSiteCopy(raw: Record<string, unknown> | null | undefined): SiteCopyConfig {
  const merged = { ...DEFAULT_SITE_COPY };
  if (!raw || typeof raw !== "object") return merged;

  (Object.keys(DEFAULT_SITE_COPY) as Array<keyof SiteCopyConfig>).forEach((key) => {
    const val = raw[key];
    if (typeof val === "string" && val.trim().length > 0) {
      merged[key] = val.trim();
    }
  });
  return merged;
}

export const getCachedSiteConfig = unstable_cache(
  async (): Promise<CachedSiteConfig> => {
    try {
      const supabase = createSupabasePublicClient();
      if (!supabase) {
        return {
          defaultEnvironment: "academic",
          defaultTokens: {},
          copy: DEFAULT_SITE_COPY,
        };
      }

      const { data, error } = await supabase
        .from("site_settings")
        .select("default_environment, default_tokens, homepage_config")
        .eq("id", 1)
        .maybeSingle();

      if (error || !data) {
        return {
          defaultEnvironment: "academic",
          defaultTokens: {},
          copy: DEFAULT_SITE_COPY,
        };
      }

      return {
        defaultEnvironment:
          data.default_environment === "esoteric" ? "esoteric" : "academic",
        defaultTokens:
          data.default_tokens && typeof data.default_tokens === "object"
            ? (data.default_tokens as Record<string, string>)
            : {},
        copy: mergeSiteCopy(data.homepage_config as Record<string, unknown>),
      };
    } catch {
      return {
        defaultEnvironment: "academic",
        defaultTokens: {},
        copy: DEFAULT_SITE_COPY,
      };
    }
  },
  ["sinvesintra-site-config"],
  { revalidate: 60, tags: ["site-config"] }
);

export const getCachedCategories = unstable_cache(
  async (): Promise<Category[]> => {
    try {
      const supabase = createSupabasePublicClient();
      if (!supabase) return [];
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true });
      if (error) return [];
      return (data as Category[] | null) ?? [];
    } catch {
      return [];
    }
  },
  ["sinvesintra-public-categories"],
  { revalidate: 60, tags: ["catalog"] }
);

export const getCachedHomepageCounts = unstable_cache(
  async () => {
    try {
      const supabase = createSupabasePublicClient();
      if (!supabase) return { publications: 0, collections: 0, visualWorks: 0 };

      const [pubs, cols, visuals] = await Promise.all([
        supabase
          .from("publications")
          .select("*", { count: "exact", head: true })
          .eq("status", "published"),
        supabase
          .from("collections")
          .select("*", { count: "exact", head: true })
          .eq("status", "published"),
        supabase
          .from("visual_works")
          .select("*", { count: "exact", head: true })
          .eq("status", "published"),
      ]);

      return {
        publications: pubs.error ? 0 : (pubs.count ?? 0),
        collections: cols.error ? 0 : (cols.count ?? 0),
        visualWorks: visuals.error ? 0 : (visuals.count ?? 0),
      };
    } catch {
      return { publications: 0, collections: 0, visualWorks: 0 };
    }
  },
  ["sinvesintra-homepage-counts"],
  { revalidate: 60, tags: ["catalog"] }
);

export const getCachedApprovedFeedback = unstable_cache(
  async (): Promise<ReaderFeedbackEntry[]> => {
    try {
      const supabase = createSupabasePublicClient();
      if (!supabase) return [];

      const { data, error } = await supabase
        .from("reader_feedback")
        .select("id, display_name, message, created_at")
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .limit(6);

      if (error) return [];
      return (data as ReaderFeedbackEntry[] | null) ?? [];
    } catch {
      return [];
    }
  },
  ["sinvesintra-approved-reader-feedback"],
  { revalidate: 300, tags: ["reader-feedback"] }
);
