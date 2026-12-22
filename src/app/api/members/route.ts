import { NextResponse } from "next/server";
import { getSquadMembers } from "@/lib/squad";

export const dynamic = "force-dynamic";

export async function GET() {
  const result = await getSquadMembers();
  return NextResponse.json({
    ok: true,
    members: result.members,
  });
}
