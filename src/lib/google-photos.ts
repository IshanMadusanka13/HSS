import { getSupabaseAdmin } from "@/lib/supabase/server";
import type {
  GalleryAlbum,
  GalleryConnectionStatus,
  GalleryMediaItem,
} from "@/lib/types";

const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v2/userinfo";
const PHOTOS_API_BASE = "https://photoslibrary.googleapis.com/v1";

const GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/photoslibrary.readonly.appcreateddata",
  "https://www.googleapis.com/auth/photoslibrary.appendonly",
  "https://www.googleapis.com/auth/photoslibrary.edit.appcreateddata",
  "https://www.googleapis.com/auth/userinfo.email",
  "openid",
];

export interface RawGoogleAlbum {
  id: string;
  title: string;
  mediaItemsCount: number;
  coverPhotoBaseUrl: string;
}

// Short server-side memory cache (20 min) so Google's ~60-min baseUrls stay fresh & fast
let cachedAlbumsSnapshot: { fetchedAt: number; albums: RawGoogleAlbum[] } | null = null;
const ALBUMS_CACHE_TTL_MS = 20 * 60 * 1000;

function getGoogleClientConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new Error(
      "Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET in environment variables."
    );
  }
  return { clientId, clientSecret };
}

export function buildGoogleOAuthUrl(redirectUri: string): string {
  const { clientId } = getGoogleClientConfig();
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    scope: GOOGLE_SCOPES.join(" "),
  });
  return `${GOOGLE_AUTH_URL}?${params.toString()}`;
}

export async function exchangeGoogleCodeAndStore(
  code: string,
  redirectUri: string
): Promise<{ email: string }> {
  const { clientId, clientSecret } = getGoogleClientConfig();

  const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });

  const tokenData = (await tokenRes.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    error?: string;
    error_description?: string;
  };

  if (!tokenRes.ok || !tokenData.access_token) {
    throw new Error(
      tokenData.error_description ||
        tokenData.error ||
        "Failed to exchange Google authorization code."
    );
  }

  const supabase = getSupabaseAdmin();

  // Keep existing refresh_token if Google omitted it on a repeat consent
  let refreshToken = tokenData.refresh_token;
  if (!refreshToken) {
    const { data: existing } = await supabase
      .from("gallery_auth")
      .select("refresh_token")
      .eq("id", 1)
      .maybeSingle();
    refreshToken = existing?.refresh_token ?? "";
  }

  if (!refreshToken) {
    throw new Error(
      "Google did not return a refresh token. Please remove app access in Google Account permissions and reconnect."
    );
  }

  // Fetch connected email for display inside Admin Studio
  let accountEmail = "";
  try {
    const userRes = await fetch(GOOGLE_USERINFO_URL, {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (userRes.ok) {
      const userJson = (await userRes.json()) as { email?: string };
      accountEmail = userJson.email ?? "";
    }
  } catch {
    // Optional metadata
  }

  const expiresAt = new Date(
    Date.now() + (tokenData.expires_in ?? 3500) * 1000
  ).toISOString();

  const { error: upsertError } = await supabase.from("gallery_auth").upsert(
    {
      id: 1,
      access_token: tokenData.access_token,
      refresh_token: refreshToken,
      expires_at: expiresAt,
      account_email: accountEmail,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" }
  );

  if (upsertError) {
    throw new Error(`Could not save Google tokens to Supabase: ${upsertError.message}`);
  }

  cachedAlbumsSnapshot = null;
  return { email: accountEmail };
}

export async function getGalleryConnectionStatus(): Promise<GalleryConnectionStatus> {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("gallery_auth")
      .select("refresh_token, account_email")
      .eq("id", 1)
      .maybeSingle();

    if (error) {
      return {
        connected: false,
        email: "",
        needsSetup: true,
        error: error.message,
      };
    }

    if (!data?.refresh_token && !process.env.GOOGLE_REFRESH_TOKEN) {
      return { connected: false, email: "" };
    }

    return {
      connected: true,
      email: data?.account_email || "Connected Google Account",
    };
  } catch (err) {
    return {
      connected: false,
      email: "",
      error: err instanceof Error ? err.message : "Unable to check Google Photos connection.",
    };
  }
}

export async function getValidGoogleAccessToken(): Promise<string> {
  const { clientId, clientSecret } = getGoogleClientConfig();
  const supabase = getSupabaseAdmin();

  const { data: authRow } = await supabase
    .from("gallery_auth")
    .select("access_token, refresh_token, expires_at")
    .eq("id", 1)
    .maybeSingle();

  const refreshToken =
    authRow?.refresh_token || process.env.GOOGLE_REFRESH_TOKEN?.trim();

  if (!refreshToken) {
    throw new Error("GOOGLE_NOT_CONNECTED");
  }

  // Return cached access token if it has at least 2 minutes of life left
  if (authRow?.access_token && authRow?.expires_at) {
    const expiresMs = new Date(authRow.expires_at).getTime();
    if (expiresMs - Date.now() > 2 * 60 * 1000) {
      return authRow.access_token;
    }
  }

  // Refresh the access token
  const refreshRes = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });

  const refreshData = (await refreshRes.json()) as {
    access_token?: string;
    expires_in?: number;
    error?: string;
    error_description?: string;
  };

  if (!refreshRes.ok || !refreshData.access_token) {
    if (refreshData.error === "invalid_grant") {
      throw new Error("GOOGLE_TOKEN_EXPIRED");
    }
    throw new Error(
      refreshData.error_description ||
        refreshData.error ||
        "Failed to refresh Google Photos access token."
    );
  }

  const nextExpiresAt = new Date(
    Date.now() + (refreshData.expires_in ?? 3500) * 1000
  ).toISOString();

  await supabase.from("gallery_auth").upsert(
    {
      id: 1,
      access_token: refreshData.access_token,
      refresh_token: refreshToken,
      expires_at: nextExpiresAt,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" }
  );

  return refreshData.access_token;
}

export async function fetchAllGoogleAlbums(
  forceRefresh = false
): Promise<RawGoogleAlbum[]> {
  if (
    !forceRefresh &&
    cachedAlbumsSnapshot &&
    Date.now() - cachedAlbumsSnapshot.fetchedAt < ALBUMS_CACHE_TTL_MS
  ) {
    return cachedAlbumsSnapshot.albums;
  }

  const accessToken = await getValidGoogleAccessToken();
  const albums: RawGoogleAlbum[] = [];
  let pageToken: string | undefined;

  for (let page = 0; page < 20; page++) {
    const params = new URLSearchParams({
      pageSize: "50",
      excludeNonAppCreatedData: "true",
    });
    if (pageToken) {
      params.set("pageToken", pageToken);
    }

    const res = await fetch(`${PHOTOS_API_BASE}/albums?${params.toString()}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Google Photos albums fetch failed (${res.status}): ${errText}`);
    }

    const json = (await res.json()) as {
      albums?: Array<{
        id?: string;
        title?: string;
        mediaItemsCount?: string;
        coverPhotoBaseUrl?: string;
      }>;
      nextPageToken?: string;
    };

    for (const item of json.albums ?? []) {
      if (!item.id) continue;
      albums.push({
        id: item.id,
        title: item.title || "Untitled Album",
        mediaItemsCount: Number(item.mediaItemsCount ?? 0) || 0,
        coverPhotoBaseUrl: item.coverPhotoBaseUrl || "",
      });
    }

    pageToken = json.nextPageToken;
    if (!pageToken) break;
  }

  cachedAlbumsSnapshot = { fetchedAt: Date.now(), albums };
  return albums;
}

export async function syncAlbumsIntoSupabase(): Promise<GalleryAlbum[]> {
  const rawAlbums = await fetchAllGoogleAlbums(true);
  const supabase = getSupabaseAdmin();

  const { data: existingRows, error: readErr } = await supabase
    .from("gallery_albums")
    .select("album_id, is_visible, sort_order");

  if (readErr) {
    throw new Error(readErr.message);
  }

  const existingMap = new Map<
    string,
    { is_visible: boolean; sort_order: number }
  >();
  for (const row of existingRows ?? []) {
    existingMap.set(row.album_id, {
      is_visible: Boolean(row.is_visible),
      sort_order: typeof row.sort_order === "number" ? row.sort_order : 0,
    });
  }

  const now = new Date().toISOString();
  const upsertPayload = rawAlbums.map((album, idx) => {
    const existing = existingMap.get(album.id);
    return {
      album_id: album.id,
      title: album.title,
      media_items_count: album.mediaItemsCount,
      cover_photo_base_url: album.coverPhotoBaseUrl,
      is_visible: existing ? existing.is_visible : false,
      sort_order: existing ? existing.sort_order : idx,
      last_synced_at: now,
    };
  });

  if (upsertPayload.length > 0) {
    const { error: upsertErr } = await supabase
      .from("gallery_albums")
      .upsert(upsertPayload, { onConflict: "album_id" });

    if (upsertErr) {
      throw new Error(upsertErr.message);
    }
  }

  // Remove stale albums that no longer exist in Google Photos
  const liveIds = new Set(rawAlbums.map((a) => a.id));
  const staleIds = (existingRows ?? [])
    .map((r) => r.album_id)
    .filter((id) => !liveIds.has(id));

  if (staleIds.length > 0) {
    await supabase.from("gallery_albums").delete().in("album_id", staleIds);
  }

  const { data: freshRows, error: finalErr } = await supabase
    .from("gallery_albums")
    .select(
      "album_id, title, media_items_count, cover_photo_base_url, is_visible, sort_order, last_synced_at"
    )
    .order("sort_order", { ascending: true })
    .order("title", { ascending: true });

  if (finalErr) {
    throw new Error(finalErr.message);
  }

  return (freshRows ?? []) as GalleryAlbum[];
}

export async function getVisibleGalleryAlbumsLive(): Promise<{
  albums: GalleryAlbum[];
  error?: string;
}> {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("gallery_albums")
      .select(
        "album_id, title, media_items_count, cover_photo_base_url, is_visible, sort_order, last_synced_at"
      )
      .eq("is_visible", true)
      .order("sort_order", { ascending: true })
      .order("title", { ascending: true });

    if (error) {
      return { albums: [], error: error.message };
    }

    const visibleRows = (data ?? []) as GalleryAlbum[];
    if (visibleRows.length === 0) {
      return { albums: [] };
    }

    // Refresh cover photo baseUrls live (cached 20 min) so Google's 60-min URLs never expire
    try {
      const liveAlbums = await fetchAllGoogleAlbums(false);
      const liveMap = new Map(liveAlbums.map((a) => [a.id, a]));
      const merged = visibleRows.map((row) => {
        const live = liveMap.get(row.album_id);
        if (!live) return row;
        return {
          ...row,
          title: live.title,
          media_items_count: live.mediaItemsCount,
          cover_photo_base_url: live.coverPhotoBaseUrl || row.cover_photo_base_url,
        };
      });
      return { albums: merged };
    } catch (liveErr) {
      return {
        albums: visibleRows,
        error:
          liveErr instanceof Error ? liveErr.message : "Could not refresh Google Photos.",
      };
    }
  } catch (err) {
    return {
      albums: [],
      error: err instanceof Error ? err.message : "Failed to load gallery albums.",
    };
  }
}

export async function getAdminGalleryAlbums(): Promise<{
  albums: GalleryAlbum[];
  connection: GalleryConnectionStatus;
  error?: string;
}> {
  const connection = await getGalleryConnectionStatus();
  if (connection.needsSetup) {
    return { albums: [], connection, error: connection.error };
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("gallery_albums")
      .select(
        "album_id, title, media_items_count, cover_photo_base_url, is_visible, sort_order, last_synced_at"
      )
      .order("sort_order", { ascending: true })
      .order("title", { ascending: true });

    if (error) {
      return { albums: [], connection, error: error.message };
    }

    let albums = (data ?? []) as GalleryAlbum[];

    // Refresh cover URLs if connected so admin thumbnails always look crisp
    if (connection.connected && albums.length > 0) {
      try {
        const live = await fetchAllGoogleAlbums(false);
        const liveMap = new Map(live.map((a) => [a.id, a]));
        albums = albums.map((row) => {
          const m = liveMap.get(row.album_id);
          return m
            ? {
                ...row,
                title: m.title,
                media_items_count: m.mediaItemsCount,
                cover_photo_base_url: m.coverPhotoBaseUrl || row.cover_photo_base_url,
              }
            : row;
        });
      } catch (err) {
        if (err instanceof Error && err.message === "GOOGLE_TOKEN_EXPIRED") {
          return {
            albums,
            connection: {
              ...connection,
              connected: false,
              error: "GOOGLE_TOKEN_EXPIRED",
            },
          };
        }
      }
    }

    return { albums, connection };
  } catch (err) {
    return {
      albums: [],
      connection,
      error: err instanceof Error ? err.message : "Could not load gallery albums.",
    };
  }
}

export async function fetchAlbumMediaPage(
  albumId: string,
  pageToken?: string,
  pageSize = 48
): Promise<{ items: GalleryMediaItem[]; nextPageToken?: string }> {
  const accessToken = await getValidGoogleAccessToken();

  const body: Record<string, unknown> = {
    albumId,
    pageSize: Math.min(100, Math.max(1, pageSize)),
  };
  if (pageToken) {
    body.pageToken = pageToken;
  }

  const res = await fetch(`${PHOTOS_API_BASE}/mediaItems:search`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Photos media fetch failed (${res.status}): ${errText}`);
  }

  const json = (await res.json()) as {
    mediaItems?: Array<{
      id: string;
      filename?: string;
      mimeType?: string;
      baseUrl: string;
      description?: string;
      mediaMetadata?: {
        creationTime?: string;
        width?: string;
        height?: string;
        video?: { status?: string };
      };
    }>;
    nextPageToken?: string;
  };

  const items: GalleryMediaItem[] = (json.mediaItems ?? []).map((item) => {
    const mimeType = item.mimeType ?? "image/jpeg";
    const isVideo =
      mimeType.startsWith("video/") || Boolean(item.mediaMetadata?.video);
    return {
      id: item.id,
      filename: item.filename || "media",
      mimeType,
      baseUrl: item.baseUrl,
      isVideo,
      width: Number(item.mediaMetadata?.width ?? 1200) || 1200,
      height: Number(item.mediaMetadata?.height ?? 900) || 900,
      creationTime: item.mediaMetadata?.creationTime,
      description: item.description,
      videoStatus: item.mediaMetadata?.video?.status,
    };
  });

  return {
    items,
    nextPageToken: json.nextPageToken,
  };
}

export async function fetchFreshMediaItemBaseUrl(
  mediaItemId: string
): Promise<{ baseUrl: string; isVideo: boolean } | null> {
  const accessToken = await getValidGoogleAccessToken();
  const res = await fetch(
    `${PHOTOS_API_BASE}/mediaItems/${encodeURIComponent(mediaItemId)}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    }
  );

  if (!res.ok) {
    return null;
  }

  const item = (await res.json()) as {
    baseUrl?: string;
    mimeType?: string;
    mediaMetadata?: { video?: unknown };
  };

  if (!item.baseUrl) return null;
  const isVideo =
    Boolean(item.mimeType?.startsWith("video/")) ||
    Boolean(item.mediaMetadata?.video);

  return { baseUrl: item.baseUrl, isVideo };
}

export function clearGoogleAlbumsCache() {
  cachedAlbumsSnapshot = null;
}
