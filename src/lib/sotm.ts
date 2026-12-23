import {
  ALL_SQUAD_CONTENDERS,
  formatMonthKey,
  getCurrentMonthKey,
  getNextMonthStartLabel,
  isValidRpsMove,
} from "@/lib/sotm-engine";
import { isValidSquadMemberId } from "@/lib/squad-constants";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import type {
  RpsMove,
  SotmContestView,
  SotmPastWinner,
  SotmRoundOutcome,
  SotmRoundView,
  SquadMemberId,
} from "@/lib/types";

function parseMemberArray(raw: unknown): SquadMemberId[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((v): v is SquadMemberId => isValidSquadMemberId(v));
}

export async function ensureMonthContestInitialized(
  monthKey: string
): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabaseAdmin();

  const { error: contestErr } = await supabase
    .from("sotm_contests")
    .upsert(
      { month_key: monthKey, status: "active" },
      { onConflict: "month_key", ignoreDuplicates: true }
    );

  if (contestErr) {
    return { ok: false, error: contestErr.message };
  }

  const { data: existingRounds, error: roundsErr } = await supabase
    .from("sotm_rounds")
    .select("id")
    .eq("month_key", monthKey)
    .limit(1);

  if (roundsErr) {
    return { ok: false, error: roundsErr.message };
  }

  if (!existingRounds || existingRounds.length === 0) {
    const { error: insertRoundErr } = await supabase
      .from("sotm_rounds")
      .upsert(
        {
          month_key: monthKey,
          round_number: 1,
          contenders: ALL_SQUAD_CONTENDERS,
          status: "active",
        },
        { onConflict: "month_key,round_number", ignoreDuplicates: true }
      );

    if (insertRoundErr) {
      return { ok: false, error: insertRoundErr.message };
    }
  }

  return { ok: true };
}

export interface SotmPageData {
  contest: SotmContestView;
  pastWinners: SotmPastWinner[];
  crownCounts: Record<SquadMemberId, number>;
  needsSetup?: boolean;
  error?: string;
}

export async function getSotmPageData(
  viewerId: SquadMemberId | null
): Promise<SotmPageData> {
  const monthKey = getCurrentMonthKey();
  const emptyCounts: Record<SquadMemberId, number> = {
    "elder-shit": 0,
    "middle-shit": 0,
    "younger-shitty": 0,
  };

  const fallbackContest: SotmContestView = {
    month_key: monthKey,
    month_label: formatMonthKey(monthKey),
    next_month_label: getNextMonthStartLabel(monthKey),
    status: "active",
    winner_id: null,
    completed_at: null,
    rounds: [],
  };

  try {
    const init = await ensureMonthContestInitialized(monthKey);
    if (!init.ok) {
      return {
        contest: fallbackContest,
        pastWinners: [],
        crownCounts: emptyCounts,
        needsSetup: true,
        error: init.error,
      };
    }

    const supabase = getSupabaseAdmin();

    const [contestRes, roundsRes, historyRes] = await Promise.all([
      supabase
        .from("sotm_contests")
        .select("month_key, status, winner_id, completed_at")
        .eq("month_key", monthKey)
        .single(),
      supabase
        .from("sotm_rounds")
        .select(
          "id, month_key, round_number, contenders, status, outcome, winner_id, advancing_ids, eliminated_ids, completed_at, created_at"
        )
        .eq("month_key", monthKey)
        .order("round_number", { ascending: true }),
      supabase
        .from("sotm_contests")
        .select("month_key, winner_id, completed_at")
        .eq("status", "completed")
        .not("winner_id", "is", null)
        .order("month_key", { ascending: false }),
    ]);

    if (contestRes.error || !contestRes.data) {
      return {
        contest: fallbackContest,
        pastWinners: [],
        crownCounts: emptyCounts,
        needsSetup: true,
        error: contestRes.error?.message ?? "Could not load monthly contest.",
      };
    }

    if (roundsRes.error) {
      return {
        contest: fallbackContest,
        pastWinners: [],
        crownCounts: emptyCounts,
        needsSetup: true,
        error: roundsRes.error.message,
      };
    }

    const roundRows = roundsRes.data ?? [];
    const roundIds = roundRows.map((r) => r.id);

    const movesByRound = new Map<
      string,
      Array<{ member_id: SquadMemberId; move: RpsMove }>
    >();

    if (roundIds.length > 0) {
      const { data: moveRows, error: movesErr } = await supabase
        .from("sotm_moves")
        .select("round_id, member_id, move")
        .in("round_id", roundIds);

      if (movesErr) {
        return {
          contest: fallbackContest,
          pastWinners: [],
          crownCounts: emptyCounts,
          needsSetup: true,
          error: movesErr.message,
        };
      }

      for (const m of moveRows ?? []) {
        if (!isValidSquadMemberId(m.member_id) || !isValidRpsMove(m.move)) {
          continue;
        }
        const arr = movesByRound.get(m.round_id) ?? [];
        arr.push({ member_id: m.member_id, move: m.move });
        movesByRound.set(m.round_id, arr);
      }
    }

    const rounds: SotmRoundView[] = roundRows.map((row) => {
      const rawMoves = movesByRound.get(row.id) ?? [];
      const submitted_ids = rawMoves.map((m) => m.member_id);
      const isCompleted = row.status === "completed";

      // CRITICAL: Only reveal everyone's moves after the round is completed.
      // While active, ONLY include the currently logged-in viewer's own move.
      const moves: Partial<Record<SquadMemberId, RpsMove>> = {};
      for (const entry of rawMoves) {
        if (isCompleted || (viewerId && entry.member_id === viewerId)) {
          moves[entry.member_id] = entry.move;
        }
      }

      return {
        id: row.id,
        month_key: row.month_key,
        round_number: row.round_number,
        contenders: parseMemberArray(row.contenders),
        status: isCompleted ? "completed" : "active",
        outcome: (row.outcome as SotmRoundOutcome | null) ?? null,
        winner_id: isValidSquadMemberId(row.winner_id) ? row.winner_id : null,
        advancing_ids: parseMemberArray(row.advancing_ids),
        eliminated_ids: parseMemberArray(row.eliminated_ids),
        submitted_ids,
        moves,
        completed_at: row.completed_at ?? null,
        created_at: row.created_at,
      };
    });

    const pastWinners: SotmPastWinner[] = [];
    const crownCounts: Record<SquadMemberId, number> = {
      "elder-shit": 0,
      "middle-shit": 0,
      "younger-shitty": 0,
    };

    for (const row of historyRes.data ?? []) {
      if (!isValidSquadMemberId(row.winner_id)) continue;
      crownCounts[row.winner_id] += 1;
      pastWinners.push({
        month_key: row.month_key,
        month_label: formatMonthKey(row.month_key),
        winner_id: row.winner_id,
        completed_at: row.completed_at ?? null,
      });
    }

    return {
      contest: {
        month_key: contestRes.data.month_key,
        month_label: formatMonthKey(contestRes.data.month_key),
        next_month_label: getNextMonthStartLabel(contestRes.data.month_key),
        status:
          contestRes.data.status === "completed" ? "completed" : "active",
        winner_id: isValidSquadMemberId(contestRes.data.winner_id)
          ? contestRes.data.winner_id
          : null,
        completed_at: contestRes.data.completed_at ?? null,
        rounds,
      },
      pastWinners,
      crownCounts,
    };
  } catch (err) {
    return {
      contest: fallbackContest,
      pastWinners: [],
      crownCounts: emptyCounts,
      needsSetup: true,
      error:
        err instanceof Error
          ? err.message
          : "Failed to load Shit of the Month contest.",
    };
  }
}

export interface SotmHomeSummary {
  month_label: string;
  status: "active" | "completed";
  winner_id: SquadMemberId | null;
  round_number: number;
  submitted_count: number;
  contender_count: number;
}

export async function getCurrentMonthSotmSummary(): Promise<SotmHomeSummary> {
  const monthKey = getCurrentMonthKey();
  const fallback: SotmHomeSummary = {
    month_label: formatMonthKey(monthKey),
    status: "active",
    winner_id: null,
    round_number: 1,
    submitted_count: 0,
    contender_count: 3,
  };

  try {
    const data = await getSotmPageData(null);
    if (data.needsSetup) return fallback;

    const activeRound =
      data.contest.rounds.find((r) => r.status === "active") ??
      data.contest.rounds[data.contest.rounds.length - 1];

    return {
      month_label: data.contest.month_label,
      status: data.contest.status,
      winner_id: data.contest.winner_id,
      round_number: activeRound?.round_number ?? 1,
      submitted_count: activeRound?.submitted_ids.length ?? 0,
      contender_count: activeRound?.contenders.length ?? 3,
    };
  } catch {
    return fallback;
  }
}
