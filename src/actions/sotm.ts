"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import {
  getCurrentMonthKey,
  isValidRpsMove,
  resolveRpsRound,
} from "@/lib/sotm-engine";
import {
  ensureMonthContestInitialized,
  getSotmPageData,
  type SotmPageData,
} from "@/lib/sotm";
import {
  isValidSquadMemberId,
  SQUAD_COOKIE_NAME,
} from "@/lib/squad-constants";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import type { ActionResult, RpsMove, SquadMemberId } from "@/lib/types";

export interface SubmitSotmMoveResponse extends SotmPageData {
  justCompletedRoundNumber?: number;
}

export async function fetchSotmStateAction(): Promise<
  ActionResult<SotmPageData>
> {
  try {
    const cookieStore = await cookies();
    const rawId = cookieStore.get(SQUAD_COOKIE_NAME)?.value;
    const viewerId = isValidSquadMemberId(rawId) ? rawId : null;
    const data = await getSotmPageData(viewerId);
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Could not refresh Shit of the Month state.",
    };
  }
}

export async function submitSotmMoveAction(input: {
  roundId: string;
  move: RpsMove;
}): Promise<ActionResult<SubmitSotmMoveResponse>> {
  try {
    const cookieStore = await cookies();
    const rawId = cookieStore.get(SQUAD_COOKIE_NAME)?.value;
    if (!isValidSquadMemberId(rawId)) {
      return {
        ok: false,
        error: "Please identify who you are first before locking in a move.",
      };
    }
    const memberId: SquadMemberId = rawId;

    if (!isValidRpsMove(input.move)) {
      return { ok: false, error: "Please choose Rock, Paper, or Scissors." };
    }

    const currentMonthKey = getCurrentMonthKey();
    const init = await ensureMonthContestInitialized(currentMonthKey);
    if (!init.ok) {
      return {
        ok: false,
        error:
          init.error ??
          "Please run supabase/ChangeSet04.sql in Supabase first.",
      };
    }

    const supabase = getSupabaseAdmin();

    // Load round + parent contest
    const { data: round, error: roundErr } = await supabase
      .from("sotm_rounds")
      .select("id, month_key, round_number, contenders, status")
      .eq("id", input.roundId)
      .maybeSingle();

    if (roundErr || !round) {
      return { ok: false, error: "Could not find that contest round." };
    }

    if (round.month_key !== currentMonthKey) {
      return {
        ok: false,
        error: "That round belongs to a previous calendar month.",
      };
    }

    const { data: contest, error: contestErr } = await supabase
      .from("sotm_contests")
      .select("month_key, status, winner_id")
      .eq("month_key", currentMonthKey)
      .single();

    if (contestErr || !contest) {
      return { ok: false, error: "Could not load this month's contest." };
    }

    if (contest.status === "completed") {
      return {
        ok: false,
        error:
          "This month's Shit of the Month has already been crowned! Come back next month.",
      };
    }

    if (round.status !== "active") {
      return {
        ok: false,
        error: "This round is already completed. Refreshing latest round...",
      };
    }

    const contenders = Array.isArray(round.contenders)
      ? round.contenders.filter((id): id is SquadMemberId =>
          isValidSquadMemberId(id)
        )
      : [];

    if (!contenders.includes(memberId)) {
      return {
        ok: false,
        error:
          "You were eliminated in an earlier round — watch the finalists battle it out!",
      };
    }

    // Lock in member's move (unique constraint prevents duplicate submissions)
    const { error: insertErr } = await supabase.from("sotm_moves").insert({
      round_id: round.id,
      member_id: memberId,
      move: input.move,
    });

    if (insertErr) {
      if (insertErr.code === "23505") {
        return {
          ok: false,
          error: "You already locked in your move for this round.",
        };
      }
      return { ok: false, error: insertErr.message };
    }

    // Check if all contenders for this round have now submitted
    const { data: allMoves, error: movesErr } = await supabase
      .from("sotm_moves")
      .select("member_id, move")
      .eq("round_id", round.id);

    if (movesErr) {
      return { ok: false, error: movesErr.message };
    }

    const movesByMember: Record<string, RpsMove> = {};
    for (const row of allMoves ?? []) {
      if (isValidSquadMemberId(row.member_id) && isValidRpsMove(row.move)) {
        movesByMember[row.member_id] = row.move;
      }
    }

    const allSubmitted = contenders.every((id) => Boolean(movesByMember[id]));
    let justCompletedRoundNumber: number | undefined;

    if (allSubmitted) {
      const resolution = resolveRpsRound(contenders, movesByMember);
      const nowIso = new Date().toISOString();

      // Atomic conditional transition from active -> completed to prevent race conditions
      const { data: transitioned, error: updateRoundErr } = await supabase
        .from("sotm_rounds")
        .update({
          status: "completed",
          outcome: resolution.outcome,
          winner_id: resolution.winnerId,
          advancing_ids: resolution.advancingIds,
          eliminated_ids: resolution.eliminatedIds,
          completed_at: nowIso,
        })
        .eq("id", round.id)
        .eq("status", "active")
        .select("id")
        .maybeSingle();

      if (updateRoundErr) {
        return { ok: false, error: updateRoundErr.message };
      }

      if (transitioned) {
        justCompletedRoundNumber = round.round_number;

        if (resolution.outcome === "winner" && resolution.winnerId) {
          await supabase
            .from("sotm_contests")
            .update({
              status: "completed",
              winner_id: resolution.winnerId,
              completed_at: nowIso,
            })
            .eq("month_key", currentMonthKey)
            .eq("status", "active");
        } else {
          // Draw or 2-player tiebreaker -> open the next round automatically
          await supabase.from("sotm_rounds").upsert(
            {
              month_key: currentMonthKey,
              round_number: round.round_number + 1,
              contenders: resolution.advancingIds,
              status: "active",
            },
            { onConflict: "month_key,round_number", ignoreDuplicates: true }
          );
        }
      }
    }

    revalidatePath("/");
    revalidatePath("/shit-of-the-month");

    const freshData = await getSotmPageData(memberId);
    return {
      ok: true,
      data: {
        ...freshData,
        justCompletedRoundNumber,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Could not submit your Rock Paper Scissors move.",
    };
  }
}
