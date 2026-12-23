import type { Metadata } from "next";
import { cookies } from "next/headers";
import { SotmClient } from "@/components/squad/SotmClient";
import { getSotmPageData } from "@/lib/sotm";
import { getSquadMembers } from "@/lib/squad";
import {
  isValidSquadMemberId,
  SQUAD_COOKIE_NAME,
} from "@/lib/squad-constants";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shit of the Month",
  description:
    "Monthly asynchronous Rock Paper Scissors tournament to crown the Shit of the Month.",
};

export default async function ShitOfTheMonthPage() {
  const cookieStore = await cookies();
  const rawId = cookieStore.get(SQUAD_COOKIE_NAME)?.value;
  const viewerId = isValidSquadMemberId(rawId) ? rawId : null;

  const [sotmData, membersData] = await Promise.all([
    getSotmPageData(viewerId),
    getSquadMembers(),
  ]);

  return (
    <SotmClient
      initialData={sotmData}
      initialMembers={membersData.members}
    />
  );
}
