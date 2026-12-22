import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AlbumViewerClient } from "@/components/gallery/AlbumViewerClient";
import { fetchSharedGooglePhotosAlbum } from "@/lib/google-photos-shared";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import type { GalleryMediaItem } from "@/lib/types";

export const dynamic = "force-dynamic";

interface AlbumPageProps {
  params: Promise<{ albumId: string }>;
}

async function getVisibleAlbumRecord(rawAlbumId: string) {
  const albumId = decodeURIComponent(rawAlbumId);
  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from("gallery_albums")
    .select("album_id, title, share_url, media_items_count, is_visible")
    .eq("album_id", albumId)
    .maybeSingle();

  if (!data || !data.is_visible || !data.share_url) return null;
  return data;
}

export async function generateMetadata({
  params,
}: AlbumPageProps): Promise<Metadata> {
  const { albumId } = await params;
  const album = await getVisibleAlbumRecord(albumId);
  if (!album) return { title: "Album Not Found" };

  return {
    title: `${album.title} — Shit Gallery`,
    description: `View photos and videos from ${album.title} on Holy Shit Squad.`,
  };
}

export default async function GalleryAlbumPage({ params }: AlbumPageProps) {
  const { albumId } = await params;
  const album = await getVisibleAlbumRecord(albumId);

  if (!album) {
    notFound();
  }

  let items: GalleryMediaItem[] = [];
  let totalCount = album.media_items_count;
  let loadError: string | null = null;

  try {
    const parsed = await fetchSharedGooglePhotosAlbum(album.share_url);
    items = parsed.items;
    totalCount = parsed.totalCount || parsed.items.length;
  } catch (err) {
    loadError =
      err instanceof Error ? err.message : "Could not load album items.";
  }

  return (
    <AlbumViewerClient
      albumTitle={album.title}
      albumShareUrl={album.share_url}
      totalCount={totalCount}
      allItems={items}
      initialError={loadError}
    />
  );
}
