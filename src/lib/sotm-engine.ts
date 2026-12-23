import type { RpsMove, SotmRoundOutcome, SquadMemberId } from "@/lib/types";

export const ALL_SQUAD_CONTENDERS: SquadMemberId[] = [
  "elder-shit",
  "middle-shit",
  "younger-shitty",
];

export const RPS_MOVE_OPTIONS: Array<{
  id: RpsMove;
  label: string;
  emoji: string;
  beats: string;
}> = [
  { id: "rock", label: "Rock", emoji: "🪨", beats: "Crushes Scissors" },
  { id: "paper", label: "Paper", emoji: "📄", beats: "Covers Rock" },
  { id: "scissors", label: "Scissors", emoji: "✂️", beats: "Cuts Paper" },
];

export const RPS_MOVE_MAP: Record<
  RpsMove,
  { id: RpsMove; label: string; emoji: string; beats: string }
> = {
  rock: RPS_MOVE_OPTIONS[0],
  paper: RPS_MOVE_OPTIONS[1],
  scissors: RPS_MOVE_OPTIONS[2],
};

export function isValidRpsMove(value: unknown): value is RpsMove {
  return value === "rock" || value === "paper" || value === "scissors";
}

function moveBeats(a: RpsMove, b: RpsMove): boolean {
  return (
    (a === "rock" && b === "scissors") ||
    (a === "paper" && b === "rock") ||
    (a === "scissors" && b === "paper")
  );
}

export interface RpsResolution {
  outcome: SotmRoundOutcome;
  winnerId: SquadMemberId | null;
  advancingIds: SquadMemberId[];
  eliminatedIds: SquadMemberId[];
  winningMove: RpsMove | null;
}

/**
 * Resolves a 2-player or 3-player Rock Paper Scissors round deterministically:
 * - 1 clear winner (1 vs 2, or 1 vs 1) -> outcome: "winner"
 * - 2 winners beating 1 loser (2 vs 1) -> outcome: "tiebreaker" (loser eliminated, 2 advance)
 * - All same move OR all 3 distinct moves -> outcome: "draw" (all contenders replay next round)
 */
export function resolveRpsRound(
  contenders: SquadMemberId[],
  movesByMember: Record<string, RpsMove>
): RpsResolution {
  const distinctMoves = Array.from(
    new Set(contenders.map((id) => movesByMember[id]).filter(isValidRpsMove))
  );

  if (distinctMoves.length !== 2) {
    return {
      outcome: "draw",
      winnerId: null,
      advancingIds: [...contenders],
      eliminatedIds: [],
      winningMove: null,
    };
  }

  const [m1, m2] = distinctMoves;
  const winningMove = moveBeats(m1, m2) ? m1 : m2;
  const winners = contenders.filter((id) => movesByMember[id] === winningMove);
  const losers = contenders.filter((id) => movesByMember[id] !== winningMove);

  if (winners.length === 1) {
    return {
      outcome: "winner",
      winnerId: winners[0],
      advancingIds: winners,
      eliminatedIds: losers,
      winningMove,
    };
  }

  return {
    outcome: "tiebreaker",
    winnerId: null,
    advancingIds: winners,
    eliminatedIds: losers,
    winningMove,
  };
}

/**
 * Returns the current calendar month key as "YYYY-MM" in Asia/Colombo time
 * so the contest resets cleanly at midnight on the 1st of each calendar month.
 */
export function getCurrentMonthKey(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? String(date.getUTCFullYear());
  const month =
    parts.find((p) => p.type === "month")?.value ??
    String(date.getUTCMonth() + 1).padStart(2, "0");

  return `${year}-${month}`;
}

export function formatMonthKey(monthKey: string): string {
  const [yStr, mStr] = monthKey.split("-");
  const year = Number(yStr);
  const month = Number(mStr);
  if (!year || !month) return monthKey;

  const d = new Date(Date.UTC(year, month - 1, 15));
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(d);
}

export function getNextMonthStartLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split("-");
  const year = Number(yStr);
  const month = Number(mStr);
  if (!year || !month) return "next month";

  const d = new Date(Date.UTC(year, month, 1));
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(d);
}
