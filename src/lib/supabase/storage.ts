import { getSupabasePublicEnv } from "@/lib/supabase/env";

export type PublicBucketName = "public-media" | "3d-models";

export function getPublicStorageUrl(
  bucket: PublicBucketName,
  objectPath: string | null | undefined
): string | null {
  if (!objectPath) return null;
  if (/^https?:\/\//i.test(objectPath)) return objectPath;
  const { url } = getSupabasePublicEnv();
  if (!url) return null;
  const cleanPath = objectPath.replace(/^\/+/, "");
  return `${url}/storage/v1/object/public/${bucket}/${cleanPath}`;
}
