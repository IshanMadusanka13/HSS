import { NextRequest, NextResponse } from "next/server";
import { buildGoogleOAuthUrl } from "@/lib/google-photos";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const origin = request.nextUrl.origin;
    const redirectUri = `${origin}/api/google/callback`;
    const authUrl = buildGoogleOAuthUrl(redirectUri);
    return NextResponse.redirect(authUrl);
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Could not start Google sign-in.";
    const url = new URL("/hss-studio", request.nextUrl.origin);
    url.searchParams.set("tab", "gallery");
    url.searchParams.set("google", "error");
    url.searchParams.set("msg", msg);
    return NextResponse.redirect(url);
  }
}
