import { z } from "zod";

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const footnoteSchema = z.object({
  id: z.string().min(1),
  marker: z.string().trim().min(1).max(24),
  text: z.string().trim().min(1).max(4000),
});

export const bibliographySchema = z.object({
  id: z.string().min(1),
  citation: z.string().trim().min(1).max(2000),
  url: z
    .string()
    .trim()
    .refine((val) => val === "" || /^https?:\/\//i.test(val), "URL must begin with http:// or https://")
    .optional(),
});

export const publicationSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1, "Title is required").max(260),
  slug: z.string().trim().regex(slugPattern, "Slug must be lowercase alphanumeric with hyphens"),
  subtitle: z.string().trim().max(400).default(""),
  abstract: z.string().trim().max(4000).default(""),
  content_markdown: z.string().default(""),
  footnotes: z.array(footnoteSchema).default([]),
  bibliography: z.array(bibliographySchema).default([]),
  custom_fields: z.record(z.string(), z.unknown()).default({}),
  publication_type_id: z.string().uuid().nullable().optional(),
  cover_image_path: z.string().trim().nullable().optional(),
  status: z.enum(["draft", "published", "archived"]),
  access_level: z.enum(["free", "account", "paid"]),
  reading_time_minutes: z.coerce.number().int().min(1).max(1440).optional(),
  featured: z.boolean().default(false),
  category_ids: z.array(z.string().uuid()).default([]),
  collection_ids: z.array(z.string().uuid()).default([]),
});
