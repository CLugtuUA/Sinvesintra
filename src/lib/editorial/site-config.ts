import { unstable_cache } from "next/cache";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import {
  DEFAULT_THEME_BY_ENVIRONMENT,
  THEME_PRESETS,
  type EnvironmentMode,
  type ThemeId,
} from "@/lib/theme/tokens";
import type { Category } from "@/types/database";
import type { BookstoreProduct } from "@/types/database";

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
  home_stat_publications: string;
  home_stat_collections: string;
  home_stat_visuals: string;
  home_categories_kicker: string;
  home_editions_kicker: string;
  home_editions_heading: string;
  home_editions_summary: string;
  home_editions_empty_heading: string;
  home_editions_empty_summary: string;
  home_editions_empty_link: string;
  home_feedback_kicker: string;
  home_feedback_heading: string;
  home_feedback_summary: string;
  home_recent_kicker: string;
  home_recent_heading: string;
  home_recent_link: string;
  home_division_action: string;
  home_support_kicker: string;
  home_support_heading: string;
  home_support_summary: string;
  donation_gateway_pending_heading: string;
  donation_gateway_pending_summary: string;
  donation_amount_label: string;
  donation_amount_placeholder: string;
  donation_amount_help: string;
  donation_frequency_label: string;
  donation_one_time_label: string;
  donation_monthly_label: string;
  donation_monthly_unavailable: string;
  donation_monthly_terms: string;
  donation_one_time_amount_label: string;
  donation_monthly_amount_label: string;
  donation_invalid_amount: string;
  donation_one_time_success: string;
  donation_monthly_success: string;
  donation_missing_subscription: string;
  donation_missing_order: string;
  donation_capture_failed: string;
  donation_checkout_error: string;
  donation_disclaimer: string;
  footer_support_label: string;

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
    "Independent scholarship, presented with care.",
  prospectus_summary:
    "An independent publication for essays and monographs in philosophy, psychology, intellectual history, and visual culture. Each edition brings careful research into conversation with clear, accessible writing.",
  primary_cta_label: "Browse Editions",
  secondary_cta_label: "Explore the Archive",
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
    "Explore the publication archive, research collections, visual materials, and digital editions.",
  home_stat_publications: "Published Works",
  home_stat_collections: "Collections",
  home_stat_visuals: "Visual Works",
  home_categories_kicker: "Disciplines & Categories",
  home_editions_kicker: "Selected Publications · Digital Editions",
  home_editions_heading: "Writings & Monographs",
  home_editions_summary:
    "Browse editions available for purchase. Each listing includes publication details and secure checkout.",
  home_editions_empty_heading: "New editions are in preparation.",
  home_editions_empty_summary:
    "Published writings will be listed here as digital editions become available.",
  home_editions_empty_link: "Visit the bookstore",
  home_feedback_kicker: "Reader Feedback",
  home_feedback_heading: "Perspectives from readers and viewers",
  home_feedback_summary:
    "Readers and visitors are invited to comment on the publications and visual materials. Submissions are reviewed before publication.",
  home_recent_kicker: "From the Archive",
  home_recent_heading: "Recent Publications",
  home_recent_link: "View complete archive",
  home_division_action: "Open Division",
  home_support_kicker: "Independent publishing, sustained by readers",
  home_support_heading: "Support Sinvesintra",
  home_support_summary:
    "Help sustain an independent space for analytical writing, visual research, and open inquiry.",
  donation_gateway_pending_heading: "PayPal support is not configured",
  donation_gateway_pending_summary:
    "Add the PayPal server credentials to the deployment environment to enable contributions.",
  donation_amount_label: "Contribution amount (USD)",
  donation_amount_placeholder: "10.00",
  donation_amount_help: "Enter any amount from $1.00 to $1,000.00.",
  donation_frequency_label: "Frequency",
  donation_one_time_label: "One-time",
  donation_monthly_label: "Monthly",
  donation_monthly_unavailable:
    "Monthly support needs a PayPal plan and webhook configuration.",
  donation_monthly_terms:
    "Monthly payments continue until cancelled. Manage or cancel your subscription through your PayPal account.",
  donation_one_time_amount_label: "One-time support",
  donation_monthly_amount_label: "Monthly support",
  donation_invalid_amount: "Enter a valid amount between $1.00 and $1,000.00.",
  donation_one_time_success: "Thank you for supporting Sinvesintra.",
  donation_monthly_success:
    "Thank you. Your monthly support was approved and will be recorded from PayPal’s confirmation.",
  donation_missing_subscription: "PayPal did not confirm the subscription.",
  donation_missing_order: "PayPal did not return the donation order.",
  donation_capture_failed: "Unable to confirm donation.",
  donation_checkout_error: "PayPal checkout encountered an error. Please try again.",
  donation_disclaimer:
    "Contributions support this independent publication and are not represented as charitable or tax-deductible gifts.",
  footer_support_label: "Support this work",

  div_archive_title: "Writing Archive",
  div_archive_summary:
    "Essays and monographs organized by publication type, discipline, and subject.",
  div_collections_title: "Collections",
  div_collections_summary:
    "Curated sequences of publications organized around shared questions and research themes.",
  div_visual_title: "Visual Archive",
  div_visual_summary:
    "Research-informed visual materials, diagrams, and artworks cataloged with provenance and medium records.",
  div_experience_title: "3D Exhibition",
  div_experience_summary:
    "An interactive environment for examining form, geometry, and spatial representation through selected 3D works.",
  div_bookstore_title: "Digital Bookstore",
  div_bookstore_summary:
    "Digital publications and monographs available for purchase and secure download.",
  div_newsletter_title: "Newsletter",
  div_newsletter_summary:
    "Announcements of new publications, editions, and editorial developments.",

  colophon_kicker: "Colophon",
  colophon_title: "Analytical Musings of Sinvesintra",
  colophon_description:
    "An independent scholarly publication dedicated to philosophy, psychology, intellectual history, interdisciplinary research, and visual culture.",
  colophon_footnote_left: "Analytical Musings of Sinvesintra",
  colophon_footnote_right: "Database-Driven Archival Edition",
};

export interface CachedSiteConfig {
  defaultEnvironment: EnvironmentMode;
  defaultTheme: ThemeId;
  defaultTokens: Record<string, string>;
  copy: SiteCopyConfig;
  sections: SiteSectionConfig;
}

export interface SiteSectionConfig {
  showSupportSection: boolean;
  showSupportFooterLink: boolean;
}

export const DEFAULT_SITE_SECTIONS: SiteSectionConfig = {
  showSupportSection: true,
  showSupportFooterLink: true,
};

export function mergeSiteSections(
  raw: Record<string, unknown> | null | undefined
): SiteSectionConfig {
  return {
    showSupportSection:
      raw?.show_home_support_section === "false"
        ? false
        : DEFAULT_SITE_SECTIONS.showSupportSection,
    showSupportFooterLink:
      raw?.show_footer_support_link === "false"
        ? false
        : DEFAULT_SITE_SECTIONS.showSupportFooterLink,
  };
}

export interface ReaderFeedbackEntry {
  id: string;
  display_name: string;
  message: string;
  created_at: string;
}

export type FeaturedEdition = Pick<
  BookstoreProduct,
  "id" | "slug" | "title" | "description" | "price_cents" | "currency" | "product_type" | "preview_image_path"
>;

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
          defaultTheme: DEFAULT_THEME_BY_ENVIRONMENT.academic,
          defaultTokens: {},
          copy: DEFAULT_SITE_COPY,
          sections: DEFAULT_SITE_SECTIONS,
        };
      }

      let data: Record<string, unknown> | null = null;
      const currentSettings = await supabase
        .from("site_settings")
        .select("default_environment, default_theme, default_tokens, homepage_config")
        .eq("id", 1)
        .maybeSingle();

      if (!currentSettings.error) {
        data = (currentSettings.data as unknown as Record<string, unknown> | null) ?? null;
      } else {
        // Continue serving existing copy if migration 0009 has not been applied yet.
        const legacySettings = await supabase
          .from("site_settings")
          .select("default_environment, default_tokens, homepage_config")
          .eq("id", 1)
          .maybeSingle();
        if (!legacySettings.error) {
          data = (legacySettings.data as unknown as Record<string, unknown> | null) ?? null;
        }
      }

      if (!data) {
        return {
          defaultEnvironment: "academic",
          defaultTheme: DEFAULT_THEME_BY_ENVIRONMENT.academic,
          defaultTokens: {},
          copy: DEFAULT_SITE_COPY,
          sections: DEFAULT_SITE_SECTIONS,
        };
      }

      const defaultEnvironment: EnvironmentMode =
        data.default_environment === "esoteric" ? "esoteric" : "academic";
      const defaultTheme: ThemeId =
        typeof data.default_theme === "string" &&
        Object.prototype.hasOwnProperty.call(THEME_PRESETS, data.default_theme)
          ? (data.default_theme as ThemeId)
          : DEFAULT_THEME_BY_ENVIRONMENT[defaultEnvironment];

      return {
        defaultEnvironment,
        defaultTheme,
        defaultTokens:
          data.default_tokens && typeof data.default_tokens === "object"
            ? (data.default_tokens as Record<string, string>)
            : {},
        copy: mergeSiteCopy(data.homepage_config as Record<string, unknown>),
        sections: mergeSiteSections(
          data.homepage_config as Record<string, unknown>
        ),
      };
    } catch {
      return {
        defaultEnvironment: "academic",
        defaultTheme: DEFAULT_THEME_BY_ENVIRONMENT.academic,
        defaultTokens: {},
        copy: DEFAULT_SITE_COPY,
        sections: DEFAULT_SITE_SECTIONS,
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

export const getCachedFeaturedEditions = unstable_cache(
  async (): Promise<FeaturedEdition[]> => {
    try {
      const supabase = createSupabasePublicClient();
      if (!supabase) return [];

      const { data, error } = await supabase
        .from("bookstore_products")
        .select("id, slug, title, description, price_cents, currency, product_type, preview_image_path")
        .eq("status", "published")
        .gt("price_cents", 0)
        .order("created_at", { ascending: false })
        .limit(3);

      if (error) return [];
      return (data as FeaturedEdition[] | null) ?? [];
    } catch {
      return [];
    }
  },
  ["sinvesintra-featured-paid-editions"],
  { revalidate: 60, tags: ["catalog"] }
);
