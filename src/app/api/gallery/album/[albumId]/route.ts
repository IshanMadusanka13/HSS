import { NextRequest, NextResponse } from "next/server";
import { fetchAlbumMediaPage } from "@/lib/google-photos";
import { getSupabaseAdmin } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ albumId: string }> }
) {
  const { albumId } = await context.params;
  const decodedId = decodeURIComponent(albumId);
  const pageToken = request.nextUrl.searchParams.get("pageToken") ?? undefined;

  try {
    // Verify album is explicitly approved/visible for public readers
    const supabase = getSupabaseAdmin();
    const { data: album } = await supabase
      .from("gallery_albums")
      .select("album_id, is_visible")
      .eq("album_id", decodedId)
      .maybeSingle();

    if (!album || !album.is_visible) {
      return NextResponse.json(
        { ok: false, error: "Album not available." },
        { status: 404 }
      );
    }

    const page = await fetchAlbumMediaPage(decodedId, pageToken, 48);
    return NextResponse.json({
      ok: true,
      items: page.items,
      nextPageToken: page.nextPageToken ?? null,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load album media.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
