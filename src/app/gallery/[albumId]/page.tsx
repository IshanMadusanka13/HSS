import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AlbumViewerClient } from "@/components/gallery/AlbumViewerClient";
import { fetchAlbumMediaPage } from "@/lib/google-photos";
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
    .select("album_id, title, media_items_count, is_visible")
    .eq("album_id", albumId)
    .maybeSingle();

  if (!data || !data.is_visible) return null;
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
  let nextPageToken: string | undefined;
  let loadError: string | undefined;

  try {
    const page = await fetchAlbumMediaPage(album.album_id, undefined, 48);
    items = page.items;
    nextPageToken = page.nextPageToken;
  } catch (err) {
    loadError =
      err instanceof Error ? err.message : "Could not load album items.";
  }

  return (
    <AlbumViewerClient
      albumId={album.album_id}
      albumTitle={album.title}
      totalCount={album.media_items_count}
      initialItems={items}
      initialNextPageToken={nextPageToken ?? null}
      initialError={loadError ?? null}
    />
  );
}
