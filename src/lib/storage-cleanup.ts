import { getSupabaseAdmin } from "@/lib/supabase/server";

const BUCKET = "story-images";
const MARKER = `/storage/v1/object/public/${BUCKET}/`;

export function extractStoragePath(url: string): string | null {
  const index = url.indexOf(MARKER);
  if (index === -1) return null;
  const rawPath = url.slice(index + MARKER.length).split("?")[0];
  return rawPath ? decodeURIComponent(rawPath) : null;
}

export async function removeStorageUrlsBestEffort(urls: string[]): Promise<void> {
  const paths = urls
    .map(extractStoragePath)
    .filter((p): p is string => Boolean(p));

  if (paths.length === 0) return;

  try {
    const supabase = getSupabaseAdmin();
    await supabase.storage.from(BUCKET).remove(paths);
  } catch {
    // Best-effort cleanup; do not block main mutation
  }
}
