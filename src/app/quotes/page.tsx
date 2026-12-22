import type { Metadata } from "next";
import { QuotesClient } from "@/components/squad/QuotesClient";
import { getSquadMembers, getSquadQuotes } from "@/lib/squad";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shit Quotes",
  description: "Legendary quotes from the Holy Shit Squad — immortalized in gold.",
};

export default async function ShitQuotesPage() {
  const [quotesResult, membersResult] = await Promise.all([
    getSquadQuotes(),
    getSquadMembers(),
  ]);

  return (
    <QuotesClient
      initialQuotes={quotesResult.quotes}
      initialMembers={membersResult.members}
      needsSetup={Boolean(quotesResult.needsSetup)}
    />
  );
}
