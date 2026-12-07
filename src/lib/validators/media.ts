import { z } from "zod";

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const visualSeriesSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1, "Title is required").max(200),
  slug: z.string().trim().regex(slugPattern, "Slug must be lowercase alphanumeric with hyphens"),
  description: z.string().trim().max(2000).default(""),
  status: z.enum(["draft", "published", "archived"]),
  sort_order: z.coerce.number().int().min(0).max(10000).default(0),
});

export const visualWorkSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1, "Title is required").max(240),
  slug: z.string().trim().regex(slugPattern, "Slug must be lowercase alphanumeric with hyphens"),
  series_id: z.string().uuid().nullable().optional(),
  media_type: z.enum(["image", "video"]).default("image"),
  medium: z.string().trim().max(200).default(""),
  year_label: z.string().trim().max(80).default(""),
  dimensions: z.string().trim().max(120).default(""),
  image_path: z.string().trim().nullable().optional(),
  video_path: z
    .string()
    .trim()
    .nullable()
    .optional()
    .refine((path) => !path || !/^https?:\/\//i.test(path), "Upload videos to private visual storage"),
  video_price_cents: z.coerce.number().int().min(0).max(10_000_000).default(0),
  video_currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, "Currency must be a 3-letter ISO code")
    .default("USD"),
  caption: z.string().trim().max(2000).default(""),
  linked_publication_id: z.string().uuid().nullable().optional(),
  status: z.enum(["draft", "published", "archived"]),
  sort_order: z.coerce.number().int().min(0).max(10000).default(0),
}).superRefine((work, context) => {
  if (work.media_type === "image" && !work.image_path) {
    context.addIssue({
      code: "custom",
      path: ["image_path"],
      message: "An archival image plate is required.",
    });
  }
  if (work.media_type === "video" && !work.video_path) {
    context.addIssue({
      code: "custom",
      path: ["video_path"],
      message: "Upload a video file before saving.",
    });
  }
});

export const sceneAnnotationSchema = z.object({
  id: z.string().min(1),
  label: z.string().trim().min(1).max(100),
  position: z.tuple([z.number(), z.number(), z.number()]),
  note: z.string().trim().max(800).default(""),
});

export const sceneModelSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1, "Scene title is required").max(200),
  slug: z.string().trim().regex(slugPattern, "Slug must be lowercase alphanumeric with hyphens"),
  description: z.string().trim().max(2000).default(""),
  source_type: z.enum(["procedural", "uploaded_glb"]),
  model_storage_path: z.string().trim().nullable().optional(),
  camera_config: z
    .object({
      distance: z.coerce.number().min(1.5).max(30).default(6),
      fov: z.coerce.number().min(20).max(90).default(42),
      autoRotateSpeed: z.coerce.number().min(0).max(5).default(0.45),
    })
    .default({ distance: 6, fov: 42, autoRotateSpeed: 0.45 }),
  lighting_config: z
    .object({
      ambientIntensity: z.coerce.number().min(0).max(3).default(0.55),
      keyIntensity: z.coerce.number().min(0).max(5).default(1.6),
    })
    .default({ ambientIntensity: 0.55, keyIntensity: 1.6 }),
  annotations: z.array(sceneAnnotationSchema).default([]),
  is_active: z.boolean().default(false),
});
