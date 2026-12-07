export type UserRole = "reader" | "admin";
export type ContentStatus = "draft" | "published" | "archived";
export type PublicationAccessLevel = "free" | "account" | "paid";
export type LayoutTemplate = "essay" | "monograph" | "folio" | "notes";

export interface CustomFieldDefinition {
  key: string;
  label: string;
  type: "text" | "textarea" | "number" | "date" | "select";
  required?: boolean;
  options?: string[];
}

export interface FootnoteEntry {
  id: string;
  marker: string;
  text: string;
}

export interface BibliographyEntry {
  id: string;
  citation: string;
  url?: string;
}

export interface Profile {
  id: string;
  email: string | null;
  display_name: string;
  role: UserRole;
  appearance_preferences: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface SiteSettings {
  id: number;
  default_environment: "academic" | "esoteric";
  default_theme:
    | "visceral"
    | "transcendent"
    | "abyss"
    | "ex-voto"
    | "phantasm"
    | "ethereal"
    | "psychedelic";
  default_tokens: Record<string, string>;
  homepage_config: Record<string, unknown>;
  updated_at: string;
}

export interface PublicationType {
  id: string;
  slug: string;
  name: string;
  description: string;
  layout_template: LayoutTemplate;
  field_schema: CustomFieldDefinition[];
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  parent_id: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Collection {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  cover_image_path: string | null;
  status: ContentStatus;
  sort_order: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Publication {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  abstract: string;
  content_markdown: string;
  content_json: Record<string, unknown>;
  footnotes: FootnoteEntry[];
  bibliography: BibliographyEntry[];
  custom_fields: Record<string, unknown>;
  publication_type_id: string | null;
  cover_image_path: string | null;
  status: ContentStatus;
  access_level: PublicationAccessLevel;
  reading_time_minutes: number;
  featured: boolean;
  author_id: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface VisualSeries {
  id: string;
  slug: string;
  title: string;
  description: string;
  status: ContentStatus;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface VisualWork {
  id: string;
  slug: string;
  title: string;
  series_id: string | null;
  media_type: "image" | "video";
  medium: string;
  year_label: string;
  dimensions: string;
  image_path: string | null;
  video_path: string | null;
  video_product_id: string | null;
  caption: string;
  metadata: Record<string, unknown>;
  linked_publication_id: string | null;
  status: ContentStatus;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface SceneModel {
  id: string;
  slug: string;
  title: string;
  description: string;
  source_type: "procedural" | "uploaded_glb";
  model_storage_path: string | null;
  camera_config: Record<string, unknown>;
  lighting_config: Record<string, unknown>;
  annotations: Array<{ id: string; label: string; position: [number, number, number]; note: string }>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface BookstoreProduct {
  id: string;
  slug: string;
  title: string;
  description: string;
  price_cents: number;
  currency: string;
  product_type: "ebook_pdf" | "ebook_epub" | "bundle" | "monograph" | "video";
  asset_storage_path: string | null;
  preview_image_path: string | null;
  linked_publication_id: string | null;
  linked_collection_id: string | null;
  status: ContentStatus;
  created_at: string;
  updated_at: string;
}
