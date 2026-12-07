import { z } from "zod";

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const bookstoreProductSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1, "Edition title is required").max(220),
  slug: z.string().trim().regex(slugPattern, "Slug must be lowercase alphanumeric with hyphens"),
  description: z.string().trim().max(3000).default(""),
  price_cents: z.coerce.number().int().min(0).max(10_000_000),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, "Currency must be a 3-letter ISO code")
    .default("USD"),
  product_type: z.enum(["ebook_pdf", "ebook_epub", "bundle", "monograph", "video"]),
  asset_storage_path: z.string().trim().nullable().optional(),
  preview_image_path: z.string().trim().nullable().optional(),
  linked_publication_id: z.string().uuid().nullable().optional(),
  linked_collection_id: z.string().uuid().nullable().optional(),
  status: z.enum(["draft", "published", "archived"]),
});
