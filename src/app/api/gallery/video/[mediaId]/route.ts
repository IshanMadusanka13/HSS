import { NextRequest, NextResponse } from "next/server";
import { fetchFreshMediaItemBaseUrl } from "@/lib/google-photos";

export const dynamic = "force-dynamic";

/**
 * Redirects to a fresh Google Photos video stream (=dv) so mobile & desktop browsers
 * can stream full-quality videos directly from Google's CDN with Range seeking
 * and without hitting Vercel's serverless response size limit.
 */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ mediaId: string }> }
) {
  const { mediaId } = await context.params;
  const decodedId = decodeURIComponent(mediaId);

  try {
    const media = await fetchFreshMediaItemBaseUrl(decodedId);
    if (!media) {
      return NextResponse.json(
        { ok: false, error: "Media item not found." },
        { status: 404 }
      );
    }

    const targetUrl = media.isVideo
      ? `${media.baseUrl}=dv`
      : `${media.baseUrl}=w2048`;

    return NextResponse.redirect(targetUrl, {
      status: 302,
      headers: {
        "Cache-Control": "private, max-age=300",
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unable to stream video.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
