"use server";

import { revalidatePath } from "next/cache";
import {
  clearGoogleAlbumsCache,
  syncAlbumsIntoSupabase,
} from "@/lib/google-photos";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import type { ActionResult, GalleryAlbum } from "@/lib/types";

export async function syncGoogleAlbumsAction(): Promise<
  ActionResult<GalleryAlbum[]>
> {
  try {
    const albums = await syncAlbumsIntoSupabase();
    revalidatePath("/");
    revalidatePath("/gallery");
    revalidatePath("/hss-studio");
    return { ok: true, data: albums };
  } catch (err) {
    const raw = err instanceof Error ? err.message : "Could not sync albums.";
    const friendly =
      raw === "GOOGLE_NOT_CONNECTED"
        ? "Google Photos is not connected yet. Click 'Connect Google Photos' first."
        : raw === "GOOGLE_TOKEN_EXPIRED"
          ? "Your Google Photos session expired. Click 'Reconnect Google Photos' to refresh it."
          : raw;
    return { ok: false, error: friendly };
  }
}

export async function saveAlbumVisibilityAction(
  visibleAlbumIds: string[]
): Promise<ActionResult> {
  try {
    const supabase = getSupabaseAdmin();
    const visibleSet = new Set(visibleAlbumIds);

    const { data: allRows, error: fetchErr } = await supabase
      .from("gallery_albums")
      .select("album_id");

    if (fetchErr) {
      return { ok: false, error: fetchErr.message };
    }

    const updates = (allRows ?? []).map((row) =>
      supabase
        .from("gallery_albums")
        .update({ is_visible: visibleSet.has(row.album_id) })
        .eq("album_id", row.album_id)
    );

    const results = await Promise.all(updates);
    const failed = results.find((r) => r.error);
    if (failed?.error) {
      return { ok: false, error: failed.error.message };
    }

    revalidatePath("/");
    revalidatePath("/gallery");
    revalidatePath("/hss-studio");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to save album visibility settings.",
    };
  }
}

export async function disconnectGooglePhotosAction(): Promise<ActionResult> {
  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from("gallery_auth").delete().eq("id", 1);
    if (error) {
      return { ok: false, error: error.message };
    }
    clearGoogleAlbumsCache();
    revalidatePath("/");
    revalidatePath("/gallery");
    revalidatePath("/hss-studio");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to disconnect Google Photos.",
    };
  }
}
