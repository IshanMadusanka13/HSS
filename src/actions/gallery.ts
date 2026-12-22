"use server";

import { revalidatePath } from "next/cache";
import {
  clearSharedAlbumCache,
  fetchSharedGooglePhotosAlbum,
} from "@/lib/google-photos-shared";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import type { ActionResult, GalleryAlbum } from "@/lib/types";

export async function addSharedAlbumAction(input: {
  shareUrl: string;
  customTitle?: string;
}): Promise<ActionResult<GalleryAlbum>> {
  try {
    const parsed = await fetchSharedGooglePhotosAlbum(input.shareUrl, true);
    const supabase = getSupabaseAdmin();

    const { data: existing } = await supabase
      .from("gallery_albums")
      .select("album_id, is_visible, sort_order")
      .eq("album_id", parsed.albumId)
      .maybeSingle();

    const { data: lastRow } = await supabase
      .from("gallery_albums")
      .select("sort_order")
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();

    const nextOrder =
      typeof existing?.sort_order === "number"
        ? existing.sort_order
        : typeof lastRow?.sort_order === "number"
          ? lastRow.sort_order + 1
          : 0;

    const finalTitle = input.customTitle?.trim() || parsed.title;

    const { data, error } = await supabase
      .from("gallery_albums")
      .upsert(
        {
          album_id: parsed.albumId,
          title: finalTitle,
          share_url: parsed.shareUrl,
          media_items_count: parsed.totalCount,
          cover_photo_base_url: parsed.coverPhotoBaseUrl,
          is_visible: existing ? Boolean(existing.is_visible) : true,
          sort_order: nextOrder,
          last_synced_at: new Date().toISOString(),
        },
        { onConflict: "album_id" }
      )
      .select(
        "album_id, title, share_url, media_items_count, cover_photo_base_url, is_visible, sort_order, last_synced_at"
      )
      .single();

    if (error || !data) {
      return {
        ok: false,
        error: error?.message ?? "Could not save shared album.",
      };
    }

    revalidatePath("/");
    revalidatePath("/gallery");
    revalidatePath("/hss-studio");

    return { ok: true, data: data as GalleryAlbum };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to read Google Photos shared album link.",
    };
  }
}

export async function refreshSharedAlbumAction(
  albumId: string
): Promise<ActionResult<GalleryAlbum>> {
  try {
    const supabase = getSupabaseAdmin();
    const { data: existing, error: fetchErr } = await supabase
      .from("gallery_albums")
      .select("album_id, share_url, title")
      .eq("album_id", albumId)
      .maybeSingle();

    if (fetchErr || !existing?.share_url) {
      return { ok: false, error: "Album not found." };
    }

    clearSharedAlbumCache(existing.share_url);
    const parsed = await fetchSharedGooglePhotosAlbum(existing.share_url, true);

    const { data, error } = await supabase
      .from("gallery_albums")
      .update({
        title: parsed.title || existing.title,
        share_url: parsed.shareUrl,
        media_items_count: parsed.totalCount,
        cover_photo_base_url: parsed.coverPhotoBaseUrl,
        last_synced_at: new Date().toISOString(),
      })
      .eq("album_id", albumId)
      .select(
        "album_id, title, share_url, media_items_count, cover_photo_base_url, is_visible, sort_order, last_synced_at"
      )
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message ?? "Could not refresh album." };
    }

    revalidatePath("/");
    revalidatePath("/gallery");
    revalidatePath(`/gallery/${encodeURIComponent(albumId)}`);
    revalidatePath("/hss-studio");

    return { ok: true, data: data as GalleryAlbum };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Could not refresh album data.",
    };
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

export async function deleteSharedAlbumAction(
  albumId: string
): Promise<ActionResult> {
  try {
    const supabase = getSupabaseAdmin();
    const { data: existing } = await supabase
      .from("gallery_albums")
      .select("share_url")
      .eq("album_id", albumId)
      .maybeSingle();

    const { error } = await supabase
      .from("gallery_albums")
      .delete()
      .eq("album_id", albumId);

    if (error) {
      return { ok: false, error: error.message };
    }

    if (existing?.share_url) {
      clearSharedAlbumCache(existing.share_url);
    }

    revalidatePath("/");
    revalidatePath("/gallery");
    revalidatePath("/hss-studio");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not remove album.",
    };
  }
}

export async function reorderGalleryAlbumsAction(
  orderedAlbumIds: string[]
): Promise<ActionResult> {
  try {
    const supabase = getSupabaseAdmin();
    const updates = orderedAlbumIds.map((id, index) =>
      supabase
        .from("gallery_albums")
        .update({ sort_order: index })
        .eq("album_id", id)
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
      error: err instanceof Error ? err.message : "Failed to reorder albums.",
    };
  }
}
