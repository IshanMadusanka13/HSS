import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * Twice-weekly Supabase keep-alive endpoint.
 * Scheduled via vercel.json every Wednesday & Saturday at 06:00 UTC (11:30 AM UTC+5:30).
 */
export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const supabase = getSupabaseAdmin();
    const now = new Date().toISOString();

    const { error: pingError } = await supabase
      .from("keep_alive")
      .upsert({ id: 1, last_ping_at: now }, { onConflict: "id" });

    if (pingError) {
      // Fallback read if keep_alive table hasn't been created yet
      const { error: readError } = await supabase
        .from("books")
        .select("id")
        .limit(1);

      if (readError) {
        return NextResponse.json(
          { ok: false, error: readError.message },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      ok: true,
      pingedAt: now,
      schedule: "Wednesdays & Saturdays at 06:00 UTC",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Keep-alive failed";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
