import { getSupabaseAdmin } from "@/lib/supabase/server";
import type { GalleryAlbum, GalleryMediaItem } from "@/lib/types";

export interface ParsedSharedAlbum {
  albumId: string;
  title: string;
  shareUrl: string;
  coverPhotoBaseUrl: string;
  totalCount: number;
  items: GalleryMediaItem[];
}

const ALLOWED_HOSTS = new Set(["photos.app.goo.gl", "photos.google.com"]);
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

const parsedAlbumCache = new Map<
  string,
  { fetchedAt: number; data: ParsedSharedAlbum }
>();

export function validateGooglePhotosShareUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error("Please enter a valid Google Photos share URL.");
  }

  if (parsed.protocol !== "https:") {
    throw new Error("Share link must start with https://");
  }

  if (!ALLOWED_HOSTS.has(parsed.hostname)) {
    throw new Error(
      "Link must be a Google Photos shared album link (photos.app.goo.gl or photos.google.com)."
    );
  }

  return parsed.toString();
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

function cleanOgTitle(rawTitle: string): string {
  const decoded = decodeHtmlEntities(rawTitle);
  // Google Photos og:title often looks like: "2019 Badulla Trip · May 24 – 26, 2019 📸"
  const splitIdx = decoded.indexOf("·");
  if (splitIdx > 0) {
    return decoded.slice(0, splitIdx).trim();
  }
  return decoded.replace(/\s*📸\s*$/, "").trim();
}

function extractCallbacks(html: string): Array<{ key: string; data: unknown }> {
  const results: Array<{ key: string; data: unknown }> = [];
  const regex = /AF_initDataCallback\(\{([\s\S]*?)\}\);/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(html)) !== null) {
    const block = match[1];
    const key = block.match(/key:\s*'([^']+)'/)?.[1] ?? "";
    const dataIdx = block.indexOf("data:");
    if (dataIdx === -1) continue;

    const rawDataPart = block.slice(dataIdx + 5).trim();
    const sideChannelIdx = rawDataPart.lastIndexOf(", sideChannel:");
    const jsonStr =
      sideChannelIdx !== -1
        ? rawDataPart.slice(0, sideChannelIdx).trim()
        : rawDataPart;

    try {
      results.push({ key, data: JSON.parse(jsonStr) });
    } catch {
      // Ignore non-JSON callback blocks
    }
  }

  return results;
}

function detectVideoMeta(item: unknown[]): {
  isVideo: boolean;
  durationMs?: number;
} {
  // In Google Photos shared-album payloads, VideoInfo is stored under protobuf
  // extension key "76647426" (typically inside item[9] or item[15]) with durationMs at [0].
  for (const field of item) {
    if (field && typeof field === "object" && !Array.isArray(field)) {
      const rec = field as Record<string, unknown>;
      const videoExt = rec["76647426"];
      if (videoExt !== undefined && videoExt !== null) {
        let durationMs: number | undefined;
        if (Array.isArray(videoExt) && typeof videoExt[0] === "number") {
          durationMs = videoExt[0];
        } else if (typeof videoExt === "number") {
          durationMs = videoExt;
        }
        return { isVideo: true, durationMs };
      }
    }
  }

  return { isVideo: false };
}

export async function fetchSharedGooglePhotosAlbum(
  rawShareUrl: string,
  forceRefresh = false
): Promise<ParsedSharedAlbum> {
  const safeUrl = validateGooglePhotosShareUrl(rawShareUrl);

  if (!forceRefresh) {
    const cached = parsedAlbumCache.get(safeUrl);
    if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
      return cached.data;
    }
  }

  const res = await fetch(safeUrl, {
    redirect: "follow",
    cache: "no-store",
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      "Accept-Language": "en-US,en;q=0.9",
    },
  });

  if (!res.ok) {
    throw new Error(
      `Could not open that Google Photos link (HTTP ${res.status}). Make sure link sharing is enabled.`
    );
  }

  const finalUrl = res.url || safeUrl;
  const html = await res.text();

  // Extract fallback OpenGraph tags
  const ogTitleMatch = html.match(/property="og:title"\s+content="([^"]+)"/);
  const ogImageMatch = html.match(/property="og:image"\s+content="([^"]+)"/);
  const fallbackTitle = ogTitleMatch ? cleanOgTitle(ogTitleMatch[1]) : "Untitled Album";
  const fallbackCover = ogImageMatch
    ? decodeHtmlEntities(ogImageMatch[1]).split("=")[0]
    : "";

  const callbacks = extractCallbacks(html);

  // Locate the primary album payload (typically key === "ds:1")
  const primary =
    callbacks.find(
      (c) =>
        c.key === "ds:1" &&
        Array.isArray(c.data) &&
        Array.isArray((c.data as unknown[])[1])
    ) ??
    callbacks.find(
      (c) =>
        Array.isArray(c.data) &&
        Array.isArray((c.data as unknown[])[1]) &&
        JSON.stringify((c.data as unknown[])[1]).includes(
          "lh3.googleusercontent.com"
        )
    );

  if (!primary || !Array.isArray(primary.data)) {
    throw new Error(
      "Could not read album data from this link. Please make sure it is a public Google Photos shared album link."
    );
  }

  const payload = primary.data as unknown[];
  const rawItems = Array.isArray(payload[1]) ? (payload[1] as unknown[]) : [];
  const meta = Array.isArray(payload[3]) ? (payload[3] as unknown[]) : [];

  // Parse album ID & share key from metadata or final redirected URL
  const finalParsedUrl = new URL(finalUrl);
  const urlKey = finalParsedUrl.searchParams.get("key") ?? "";
  const pathAlbumId =
    finalParsedUrl.pathname.match(/\/share\/([^/?]+)/)?.[1] ?? "";

  const albumId =
    (typeof meta[0] === "string" && meta[0]) || pathAlbumId || `alb-${Date.now()}`;
  const shareKey = (typeof meta[19] === "string" && meta[19]) || urlKey;
  const title =
    (typeof meta[1] === "string" && meta[1].trim()) || fallbackTitle;

  const metaCoverArr = Array.isArray(meta[4]) ? (meta[4] as unknown[]) : null;
  const metaCoverUrl =
    metaCoverArr && typeof metaCoverArr[0] === "string" ? metaCoverArr[0] : "";

  const canonicalShareUrl =
    (typeof meta[32] === "string" && meta[32].startsWith("https://")
      ? meta[32]
      : safeUrl) || safeUrl;

  const items: GalleryMediaItem[] = [];
  for (const entry of rawItems) {
    if (!Array.isArray(entry)) continue;
    const itemId = typeof entry[0] === "string" ? entry[0] : "";
    const mediaArr = Array.isArray(entry[1]) ? (entry[1] as unknown[]) : null;
    const baseUrl =
      mediaArr && typeof mediaArr[0] === "string" ? mediaArr[0] : "";

    if (!itemId || !baseUrl || !baseUrl.includes("googleusercontent.com")) {
      continue;
    }

    const width =
      mediaArr && typeof mediaArr[1] === "number" ? mediaArr[1] : 1200;
    const height =
      mediaArr && typeof mediaArr[2] === "number" ? mediaArr[2] : 900;
    const creationMs = typeof entry[2] === "number" ? entry[2] : undefined;
    const { isVideo, durationMs } = detectVideoMeta(entry);

    const googlePhotosUrl = shareKey
      ? `https://photos.google.com/share/${encodeURIComponent(albumId)}/photo/${encodeURIComponent(itemId)}?key=${encodeURIComponent(shareKey)}`
      : canonicalShareUrl;

    items.push({
      id: itemId,
      baseUrl: baseUrl.split("=")[0],
      width,
      height,
      isVideo,
      durationMs,
      creationTime: creationMs ? new Date(creationMs).toISOString() : undefined,
      googlePhotosUrl,
    });
  }

  const coverPhotoBaseUrl =
    (metaCoverUrl && metaCoverUrl.split("=")[0]) ||
    items[0]?.baseUrl ||
    fallbackCover;

  const totalCount =
    typeof meta[21] === "number" && meta[21] > 0 ? meta[21] : items.length;

  const parsedAlbum: ParsedSharedAlbum = {
    albumId,
    title,
    shareUrl: canonicalShareUrl,
    coverPhotoBaseUrl,
    totalCount,
    items,
  };

  parsedAlbumCache.set(safeUrl, { fetchedAt: Date.now(), data: parsedAlbum });
  parsedAlbumCache.set(canonicalShareUrl, {
    fetchedAt: Date.now(),
    data: parsedAlbum,
  });

  return parsedAlbum;
}

export async function getVisibleGalleryAlbums(): Promise<{
  albums: GalleryAlbum[];
  error?: string;
}> {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("gallery_albums")
      .select(
        "album_id, title, share_url, media_items_count, cover_photo_base_url, is_visible, sort_order, last_synced_at"
      )
      .eq("is_visible", true)
      .neq("share_url", "")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) {
      return { albums: [], error: error.message };
    }

    return { albums: (data ?? []) as GalleryAlbum[] };
  } catch (err) {
    return {
      albums: [],
      error:
        err instanceof Error ? err.message : "Failed to load gallery albums.",
    };
  }
}

export async function getAdminGalleryAlbums(): Promise<{
  albums: GalleryAlbum[];
  needsSetup?: boolean;
  error?: string;
}> {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("gallery_albums")
      .select(
        "album_id, title, share_url, media_items_count, cover_photo_base_url, is_visible, sort_order, last_synced_at"
      )
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) {
      return { albums: [], needsSetup: true, error: error.message };
    }

    return { albums: (data ?? []) as GalleryAlbum[] };
  } catch (err) {
    return {
      albums: [],
      needsSetup: true,
      error:
        err instanceof Error ? err.message : "Failed to load gallery albums.",
    };
  }
}

export function clearSharedAlbumCache(shareUrl?: string) {
  if (shareUrl) {
    parsedAlbumCache.delete(shareUrl);
  } else {
    parsedAlbumCache.clear();
  }
}
