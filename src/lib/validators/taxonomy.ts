import { z } from "zod";

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const customFieldDefinitionSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1, "Field key is required")
    .regex(/^[a-z0-9_]+$/, "Field key must use lowercase letters, numbers, or underscores"),
  label: z.string().trim().min(1, "Field label is required"),
  type: z.enum(["text", "textarea", "number", "date", "select"]),
  required: z.boolean().optional(),
  options: z.array(z.string().trim().min(1)).optional(),
});

export const publicationTypeSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Name is required").max(120),
  slug: z.string().trim().regex(slugPattern, "Slug must be lowercase alphanumeric with hyphens"),
  description: z.string().trim().max(1000).default(""),
  layout_template: z.enum(["essay", "monograph", "folio", "notes"]),
  field_schema: z.array(customFieldDefinitionSchema).default([]),
  sort_order: z.coerce.number().int().min(0).max(10000).default(0),
});

export const categorySchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Name is required").max(120),
  slug: z.string().trim().regex(slugPattern, "Slug must be lowercase alphanumeric with hyphens"),
  description: z.string().trim().max(1000).default(""),
  parent_id: z.string().uuid().nullable().optional(),
  sort_order: z.coerce.number().int().min(0).max(10000).default(0),
});

export const collectionSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1, "Title is required").max(200),
  slug: z.string().trim().regex(slugPattern, "Slug must be lowercase alphanumeric with hyphens"),
  subtitle: z.string().trim().max(300).default(""),
  description: z.string().trim().max(3000).default(""),
  cover_image_path: z.string().trim().nullable().optional(),
  status: z.enum(["draft", "published", "archived"]),
  sort_order: z.coerce.number().int().min(0).max(10000).default(0),
});

export const siteSettingsSchema = z.object({
  default_environment: z.enum(["academic", "esoteric"]),
  default_theme: z.enum([
    "visceral",
    "transcendent",
    "abyss",
    "ex-voto",
    "phantasm",
    "ethereal",
    "psychedelic",
  ]),
  default_tokens: z.record(z.string(), z.string()).default({}),
  homepage_config: z.record(z.string(), z.string().max(2000).optional()).default({}),
});
