import type { Metadata } from "next";
import { MembersClient } from "@/components/squad/MembersClient";
import { getSquadMembers } from "@/lib/squad";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shit Members",
  description: "Meet the Holy Shit Squad — Elder Shit, Middle Shit, and Younger Shitty.",
};

export default async function ShitMembersPage() {
  const { members, needsSetup } = await getSquadMembers();

  return (
    <MembersClient
      initialMembers={members}
      needsSetup={Boolean(needsSetup)}
    />
  );
}
