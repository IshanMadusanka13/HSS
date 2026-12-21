import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import {
  exchangeGoogleCodeAndStore,
  syncAlbumsIntoSupabase,
} from "@/lib/google-photos";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const studioUrl = new URL("/hss-studio", origin);
  studioUrl.searchParams.set("tab", "gallery");

  const errorParam = request.nextUrl.searchParams.get("error");
  if (errorParam) {
    studioUrl.searchParams.set("google", "error");
    studioUrl.searchParams.set("msg", `Google returned: ${errorParam}`);
    return NextResponse.redirect(studioUrl);
  }

  const code = request.nextUrl.searchParams.get("code");
  if (!code) {
    studioUrl.searchParams.set("google", "error");
    studioUrl.searchParams.set("msg", "Missing authorization code from Google.");
    return NextResponse.redirect(studioUrl);
  }

  try {
    const redirectUri = `${origin}/api/google/callback`;
    await exchangeGoogleCodeAndStore(code, redirectUri);

    // Immediately sync albums so they appear ready for checkbox selection
    try {
      await syncAlbumsIntoSupabase();
    } catch {
      // Connection succeeded even if initial sync had a hiccup
    }

    revalidatePath("/");
    revalidatePath("/gallery");
    revalidatePath("/hss-studio");

    studioUrl.searchParams.set("google", "connected");
    return NextResponse.redirect(studioUrl);
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Failed to complete Google sign-in.";
    studioUrl.searchParams.set("google", "error");
    studioUrl.searchParams.set("msg", msg);
    return NextResponse.redirect(studioUrl);
  }
}
