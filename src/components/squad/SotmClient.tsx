"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Crown,
  EyeOff,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Swords,
  Trophy,
} from "lucide-react";
import { fetchSotmStateAction, submitSotmMoveAction } from "@/actions/sotm";
import { SiteNav } from "@/components/layout/SiteNav";
import { useSquadAuth } from "@/components/squad/SquadAuthProvider";
import { RPS_MOVE_MAP, RPS_MOVE_OPTIONS } from "@/lib/sotm-engine";
import type { SotmPageData } from "@/lib/sotm";
import type {
  RpsMove,
  SotmRoundView,
  SquadMember,
  SquadMemberId,
} from "@/lib/types";

interface SotmClientProps {
  initialData: SotmPageData;
  initialMembers: SquadMember[];
}

export function SotmClient({ initialData, initialMembers }: SotmClientProps) {
  const { activeMemberId, members: contextMembers } = useSquadAuth();
  const members = contextMembers.length > 0 ? contextMembers : initialMembers;

  const [data, setData] = useState<SotmPageData>(initialData);
  const [selectedMove, setSelectedMove] = useState<RpsMove | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const lastSyncedViewerRef = useRef<SquadMemberId | null>(activeMemberId);

  const memberById = useMemo(() => {
    const map = new Map<SquadMemberId, SquadMember>();
    for (const m of members) {
      map.set(m.id, m);
    }
    return map;
  }, [members]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3600);
  }

  // Re-sync viewer-scoped secret moves if logged-in member changes
  useEffect(() => {
    if (!activeMemberId) return;
    if (lastSyncedViewerRef.current === activeMemberId) return;
    lastSyncedViewerRef.current = activeMemberId;
    setSelectedMove(null);
    void (async () => {
      const res = await fetchSotmStateAction();
      if (res.ok && res.data) {
        setData(res.data);
      }
    })();
  }, [activeMemberId]);

  async function handleRefresh() {
    setError(null);
    setRefreshing(true);
    try {
      const res = await fetchSotmStateAction();
      if (!res.ok || !res.data) {
        setError(res.error ?? "Could not refresh status.");
        return;
      }
      setData(res.data);
      showToast("Status refreshed!");
    } finally {
      setRefreshing(false);
    }
  }

  async function handleLockIn(round: SotmRoundView) {
    if (!selectedMove || submitting) return;
    setError(null);
    setSubmitting(true);

    try {
      const res = await submitSotmMoveAction({
        roundId: round.id,
        move: selectedMove,
      });

      if (!res.ok || !res.data) {
        setError(res.error ?? "Could not lock in your move.");
        // Refresh state in case another sibling just completed the round
        const refreshed = await fetchSotmStateAction();
        if (refreshed.ok && refreshed.data) {
          setData(refreshed.data);
        }
        return;
      }

      const nextData = res.data;
      setData(nextData);
      setSelectedMove(null);

      if (nextData.contest.status === "completed" && nextData.contest.winner_id) {
        const champ = memberById.get(nextData.contest.winner_id);
        showToast(
          `👑 ${champ?.name ?? "Champion"} is crowned Shit of the Month!`
        );
      } else if (nextData.justCompletedRoundNumber) {
        showToast(
          `Round ${nextData.justCompletedRoundNumber} completed! Next round is now open.`
        );
      } else {
        showToast(
          `Locked in ${RPS_MOVE_MAP[selectedMove].emoji} ${RPS_MOVE_MAP[selectedMove].label}!`
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  const { contest, pastWinners, crownCounts, needsSetup } = data;
  const activeRound =
    contest.status === "active"
      ? contest.rounds.find((r) => r.status === "active") ?? null
      : null;

  const completedRounds = useMemo(
    () =>
      contest.rounds
        .filter((r) => r.status === "completed")
        .slice()
        .reverse(),
    [contest.rounds]
  );

  const winnerMember = contest.winner_id
    ? (memberById.get(contest.winner_id) ?? null)
    : null;

  const myActiveMove =
    activeRound && activeMemberId ? activeRound.moves[activeMemberId] : undefined;
  const amIContender =
    Boolean(activeRound && activeMemberId) &&
    activeRound!.contenders.includes(activeMemberId!);
  const haveISubmitted =
    Boolean(activeRound && activeMemberId) &&
    activeRound!.submitted_ids.includes(activeMemberId!);

  const waitingMembers = activeRound
    ? activeRound.contenders
        .filter((id) => !activeRound.submitted_ids.includes(id))
        .map((id) => memberById.get(id)?.name ?? id)
    : [];

  return (
    <div className="flex min-h-dvh flex-col bg-[#0e1017] pb-20 text-[#f5ebd8] md:pb-0">
      <SiteNav variant="dark" />

      <main className="relative mx-auto w-full max-w-5xl flex-1 px-4 pb-14 pt-6 sm:px-6 sm:pt-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(212,164,76,0.16),transparent_70%)]"
        />

        {/* Header */}
        <div className="relative mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#d4a44c]/20 pb-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#d4a44c]">
              <Crown className="h-3.5 w-3.5" />
              {contest.month_label}
            </p>
            <h1 className="mt-0.5 font-[family-name:var(--font-display)] text-2xl font-bold text-[#f5ebd8] sm:text-3xl">
              Shit of the Month
            </h1>
          </div>

          <button
            type="button"
            disabled={refreshing}
            onClick={handleRefresh}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#d4a44c]/35 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-[#f3cf82] transition hover:border-[#f3cf82]/70 hover:bg-white/10 active:scale-95 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        </div>

        {needsSetup && (
          <div className="relative mb-6 flex items-start gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div>
              Run{" "}
              <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-amber-100">
                supabase/ChangeSet04.sql
              </code>{" "}
              in your Supabase Dashboard &rarr; SQL Editor to activate the Shit
              of the Month contest.
            </div>
          </div>
        )}

        {error && (
          <div className="relative mb-6 rounded-2xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {error}
          </div>
        )}

        {/* ================================================================
            STATE A: WINNER ALREADY CROWNED FOR THIS CALENDAR MONTH
           ================================================================ */}
        {contest.status === "completed" && winnerMember && (
          <section className="relative mb-8 overflow-hidden rounded-[28px] border border-[#f3cf82]/60 bg-gradient-to-b from-[#1e1a27] via-[#151724] to-[#10121b] p-6 text-center shadow-[0_0_60px_-15px_rgba(212,164,76,0.4)] sm:p-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_18%,rgba(243,207,130,0.22),transparent_62%)]"
            />

            <div className="relative z-10 flex flex-col items-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f3cf82]/50 bg-[#8c2332]/85 px-4 py-1 text-[11px] font-bold uppercase tracking-[0.22em] text-[#fff8ea] shadow-md">
                <Crown className="h-3.5 w-3.5 text-[#f3cf82]" />
                {contest.month_label} Champion
              </span>

              {/* Crowned Portrait */}
              <div className="relative mt-6">
                <div
                  aria-hidden="true"
                  className="absolute -inset-3 rounded-full bg-gradient-to-tr from-[#8c2332]/50 via-[#f3cf82]/40 to-[#d4a44c]/40 blur-xl"
                />
                <div className="relative flex h-36 w-36 items-center justify-center rounded-full border-[3px] border-[#f3cf82] bg-[#141722] p-1 shadow-2xl sm:h-44 sm:w-44">
                  <div className="h-full w-full overflow-hidden rounded-full">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={winnerMember.avatar_url}
                      alt={winnerMember.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <span className="absolute -top-4 flex h-10 w-10 items-center justify-center rounded-full border border-[#f3cf82] bg-[#171923] text-[#f3cf82] shadow-lg">
                    <Crown className="h-5 w-5 fill-[#f3cf82]/25" />
                  </span>
                </div>
              </div>

              <h2 className="gold-title-gradient mt-6 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight sm:text-5xl">
                {winnerMember.name}
              </h2>
              <p className="mt-2 font-serif text-sm italic text-[#d5cab8] sm:text-base">
                Reigning Shit of the Month for {contest.month_label}!
              </p>

              {/* Locked until next calendar month notice */}
              <div className="mt-6 inline-flex items-center gap-2 rounded-2xl border border-[#d4a44c]/30 bg-black/35 px-4 py-2.5 text-xs text-[#cfc3b0]">
                <Calendar className="h-4 w-4 shrink-0 text-[#d4a44c]" />
                <span>
                  Contest closed for {contest.month_label}. Next crown battle
                  opens on{" "}
                  <strong className="text-[#f3cf82]">
                    {contest.next_month_label}
                  </strong>
                  .
                </span>
              </div>
            </div>
          </section>
        )}

        {/* ================================================================
            STATE B: ACTIVE ROCK PAPER SCISSORS ROUND
           ================================================================ */}
        {!needsSetup && contest.status === "active" && activeRound && (
          <section className="relative mb-8 overflow-hidden rounded-[26px] border border-[#d4a44c]/40 bg-gradient-to-b from-[#181c2b] via-[#131622] to-[#10121b] p-5 shadow-2xl sm:p-7">
            {/* Round Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d4a44c]/15 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#8c2332] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#fff8ea]">
                    <Swords className="h-3 w-3 text-[#f3cf82]" />
                    Round {activeRound.round_number}
                  </span>
                  {activeRound.contenders.length === 2 ? (
                    <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200">
                      Final Tiebreaker
                    </span>
                  ) : activeRound.round_number > 1 ? (
                    <span className="rounded-full border border-sky-400/35 bg-sky-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-200">
                      Replay Round
                    </span>
                  ) : null}
                </div>
                <h2 className="mt-2 font-[family-name:var(--font-display)] text-xl font-bold text-[#f5ebd8] sm:text-2xl">
                  Rock, Paper, Scissors — Battle for the Crown
                </h2>
              </div>

              <div className="rounded-full border border-[#d4a44c]/30 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-[#f3cf82]">
                {activeRound.submitted_ids.length} /{" "}
                {activeRound.contenders.length} Inputted
              </div>
            </div>

            {/* LIVE INPUT STATUS FOR THIS ROUND */}
            <div className="mt-5">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#a99f91]">
                Round {activeRound.round_number} Submissions
              </p>

              <div
                className={`grid grid-cols-1 gap-3 ${
                  activeRound.contenders.length === 2
                    ? "sm:grid-cols-2"
                    : "sm:grid-cols-3"
                }`}
              >
                {activeRound.contenders.map((contenderId) => {
                  const member = memberById.get(contenderId);
                  if (!member) return null;
                  const hasInputted =
                    activeRound.submitted_ids.includes(contenderId);
                  const isMe = activeMemberId === contenderId;
                  const myMove = isMe ? activeRound.moves[contenderId] : undefined;

                  return (
                    <div
                      key={contenderId}
                      className={`flex items-center gap-3 rounded-2xl border p-3.5 transition ${
                        hasInputted
                          ? "border-emerald-400/40 bg-emerald-500/[0.08]"
                          : "border-[#d4a44c]/20 bg-white/[0.03]"
                      }`}
                    >
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border border-[#d4a44c]/55 bg-[#0e1017]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={member.avatar_url}
                          alt={member.name}
                          className="h-full w-full object-cover"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate font-[family-name:var(--font-display)] text-sm font-bold text-[#f5ebd8]">
                            {member.name}
                          </p>
                          {isMe && (
                            <span className="rounded bg-[#8c2332]/80 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#fff8ea]">
                              You
                            </span>
                          )}
                        </div>

                        {hasInputted ? (
                          <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            <span>
                              {myMove
                                ? `Locked: ${RPS_MOVE_MAP[myMove].emoji} ${RPS_MOVE_MAP[myMove].label}`
                                : "Inputted (Hidden)"}
                            </span>
                          </div>
                        ) : (
                          <div className="mt-1 flex items-center gap-1.5 text-xs font-medium text-amber-300/90">
                            <Clock className="h-3.5 w-3.5 shrink-0 animate-pulse" />
                            <span>Waiting for move...</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ACTION AREA FOR CURRENTLY LOGGED-IN SIBLING */}
            <div className="mt-6 border-t border-[#d4a44c]/15 pt-6">
              {!amIContender ? (
                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/25 p-4 text-sm text-[#c5b9a6]">
                  <Lock className="h-5 w-5 shrink-0 text-[#d4a44c]" />
                  <p>
                    You were knocked out in an earlier round this month. Sit
                    back and wait for the finalists to finish{" "}
                    <strong className="text-[#f3cf82]">
                      Round {activeRound.round_number}
                    </strong>
                    !
                  </p>
                </div>
              ) : haveISubmitted ? (
                <div className="flex flex-col items-center rounded-2xl border border-emerald-400/30 bg-emerald-500/[0.06] px-5 py-6 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/15 text-3xl shadow-inner">
                    {myActiveMove ? RPS_MOVE_MAP[myActiveMove].emoji : "🔒"}
                  </div>
                  <h3 className="mt-3 font-[family-name:var(--font-display)] text-lg font-bold text-[#f5ebd8]">
                    Your Move Is Locked In!
                  </h3>
                  <p className="mt-1 max-w-md text-xs leading-relaxed text-[#bdb2a1]">
                    {myActiveMove
                      ? `You secretly chose ${RPS_MOVE_MAP[myActiveMove].label}. `
                      : ""}
                    {waitingMembers.length > 0
                      ? `Waiting for ${waitingMembers.join(" & ")} to lock in. Results will be revealed automatically as soon as everyone inputs!`
                      : "All moves are in — hit Refresh to view the results!"}
                  </p>
                </div>
              ) : (
                <div>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-[family-name:var(--font-display)] text-lg font-bold text-[#f3cf82]">
                        Pick Your Move
                      </h3>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#a99f91]">
                        <EyeOff className="h-3.5 w-3.5 text-[#d4a44c]" />
                        Stays completely secret until everyone in Round{" "}
                        {activeRound.round_number} submits.
                      </p>
                    </div>
                  </div>

                  {/* Rock / Paper / Scissors Cards */}
                  <div className="grid grid-cols-3 gap-3 sm:gap-4">
                    {RPS_MOVE_OPTIONS.map((option) => {
                      const isSelected = selectedMove === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          disabled={submitting}
                          onClick={() => setSelectedMove(option.id)}
                          className={`group flex flex-col items-center justify-center rounded-2xl border px-3 py-5 text-center transition-all active:scale-[0.97] sm:py-6 ${
                            isSelected
                              ? "border-[#f3cf82] bg-gradient-to-b from-[#8c2332]/40 to-[#8c2332]/15 shadow-[0_0_28px_-6px_rgba(243,207,130,0.45)] ring-2 ring-[#f3cf82]/50"
                              : "border-[#d4a44c]/25 bg-[#0e1017]/80 hover:border-[#d4a44c]/65 hover:bg-[#171b28]"
                          }`}
                        >
                          <span className="text-4xl transition-transform duration-200 group-hover:scale-110 sm:text-5xl">
                            {option.emoji}
                          </span>
                          <span
                            className={`mt-3 font-[family-name:var(--font-display)] text-base font-bold sm:text-lg ${
                              isSelected ? "text-[#f3cf82]" : "text-[#f5ebd8]"
                            }`}
                          >
                            {option.label}
                          </span>
                          <span className="mt-1 hidden text-[11px] text-[#9b9184] sm:block">
                            {option.beats}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Lock In Confirm Button */}
                  <div className="mt-5 flex justify-end">
                    <button
                      type="button"
                      disabled={!selectedMove || submitting}
                      onClick={() => handleLockIn(activeRound)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-[#e5b864]/55 bg-gradient-to-b from-[#a3293a] to-[#7d1d2b] px-6 py-3.5 text-sm font-semibold text-[#fff9ee] shadow-lg shadow-[#8c2332]/30 transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
                    >
                      {submitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ShieldCheck className="h-4 w-4 text-[#f3cf82]" />
                      )}
                      {selectedMove
                        ? `Lock In ${RPS_MOVE_MAP[selectedMove].emoji} ${RPS_MOVE_MAP[selectedMove].label}`
                        : "Select Rock, Paper, or Scissors"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* ================================================================
            COMPLETED ROUNDS REVEAL FOR THIS MONTH
           ================================================================ */}
        {completedRounds.length > 0 && (
          <section className="relative mb-8">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#d4a44c]">
                  {contest.month_label} Match Log
                </p>
                <h2 className="mt-0.5 font-[family-name:var(--font-display)] text-xl font-bold text-[#f5ebd8]">
                  Completed Rounds
                </h2>
              </div>
              <span className="text-xs font-medium text-[#a99f91]">
                {completedRounds.length}{" "}
                {completedRounds.length === 1 ? "round" : "rounds"} played
              </span>
            </div>

            <div className="space-y-4">
              {completedRounds.map((round) => {
                const roundWinner = round.winner_id
                  ? memberById.get(round.winner_id)
                  : null;
                const eliminatedNames = round.eliminated_ids
                  .map((id) => memberById.get(id)?.name ?? id)
                  .join(", ");

                return (
                  <div
                    key={round.id}
                    className="rounded-[22px] border border-[#d4a44c]/25 bg-[#141722] p-5 shadow-lg"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4a44c]/15 pb-3">
                      <span className="font-[family-name:var(--font-display)] text-base font-bold text-[#f5ebd8]">
                        Round {round.round_number}
                      </span>

                      {round.outcome === "winner" && roundWinner ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f3cf82]/50 bg-[#8c2332]/85 px-3 py-1 text-[11px] font-bold text-[#fff8ea]">
                          <Crown className="h-3.5 w-3.5 text-[#f3cf82]" />
                          Winner: {roundWinner.name}
                        </span>
                      ) : round.outcome === "tiebreaker" ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-[11px] font-bold text-amber-200">
                          <Swords className="h-3.5 w-3.5" />
                          Tiebreaker! {eliminatedNames} eliminated
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/35 bg-sky-500/15 px-3 py-1 text-[11px] font-bold text-sky-200">
                          <Sparkles className="h-3.5 w-3.5" />
                          Draw — Replaying next round
                        </span>
                      )}
                    </div>

                    {/* Revealed Throws */}
                    <div
                      className={`mt-4 grid grid-cols-1 gap-3 ${
                        round.contenders.length === 2
                          ? "sm:grid-cols-2"
                          : "sm:grid-cols-3"
                      }`}
                    >
                      {round.contenders.map((contenderId) => {
                        const member = memberById.get(contenderId);
                        const move = round.moves[contenderId];
                        if (!member || !move) return null;

                        const isWinner = round.winner_id === contenderId;
                        const isEliminated =
                          round.eliminated_ids.includes(contenderId);
                        const isAdvancing =
                          round.outcome === "tiebreaker" &&
                          round.advancing_ids.includes(contenderId);

                        return (
                          <div
                            key={contenderId}
                            className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
                              isWinner
                                ? "border-[#f3cf82]/70 bg-[#f3cf82]/[0.1]"
                                : isAdvancing
                                  ? "border-emerald-400/35 bg-emerald-500/[0.07]"
                                  : isEliminated
                                    ? "border-white/10 bg-black/25 opacity-65"
                                    : "border-white/10 bg-white/[0.03]"
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-[#d4a44c]/45 bg-[#0e1017]">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={member.avatar_url}
                                  alt={member.name}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-bold text-[#f5ebd8]">
                                  {member.name}
                                </p>
                                <p className="text-[11px] font-semibold text-[#a99f91]">
                                  {isWinner
                                    ? "Crowned!"
                                    : isAdvancing
                                      ? "Advances"
                                      : isEliminated
                                        ? "Eliminated"
                                        : "Tied"}
                                </p>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5 rounded-xl border border-white/10 bg-black/35 px-3 py-1.5">
                              <span className="text-xl">
                                {RPS_MOVE_MAP[move].emoji}
                              </span>
                              <span className="text-xs font-bold text-[#f3cf82]">
                                {RPS_MOVE_MAP[move].label}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ================================================================
            ALL-TIME CROWN TALLY & HALL OF CROWNS
           ================================================================ */}
        <section className="relative rounded-[24px] border border-[#d4a44c]/20 bg-[#141722] p-5 shadow-lg sm:p-6">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-[#d4a44c]" />
            <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[#f5ebd8]">
              All-Time Crown Standings
            </h2>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3">
            {members.map((member) => {
              const count = crownCounts[member.id] ?? 0;
              return (
                <div
                  key={member.id}
                  className="flex flex-col items-center rounded-2xl border border-[#d4a44c]/20 bg-[#0e1017]/80 p-3.5 text-center"
                >
                  <div className="h-12 w-12 overflow-hidden rounded-full border border-[#d4a44c]/55">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={member.avatar_url}
                      alt={member.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <p className="mt-2 truncate text-xs font-bold text-[#f5ebd8] sm:text-sm">
                    {member.name}
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1 text-sm font-extrabold text-[#f3cf82]">
                    <Crown className="h-3.5 w-3.5" />
                    {count}
                  </p>
                </div>
              );
            })}
          </div>

          {pastWinners.length > 0 && (
            <div className="mt-5 border-t border-[#d4a44c]/15 pt-4">
              <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9b9184]">
                Hall of Crowns
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {pastWinners.map((entry) => {
                  const m = memberById.get(entry.winner_id);
                  if (!m) return null;
                  return (
                    <div
                      key={entry.month_key}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/[0.03] px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 overflow-hidden rounded-full border border-[#d4a44c]/50">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={m.avatar_url}
                            alt={m.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <span className="text-sm font-bold text-[#f3cf82]">
                          {m.name}
                        </span>
                      </div>
                      <span className="text-xs font-medium text-[#a99f91]">
                        {entry.month_label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Quick Rules Explainer */}
        <div className="relative mt-6 rounded-2xl border border-white/8 bg-white/[0.02] px-4 py-3.5 text-xs leading-relaxed text-[#968c7d]">
          <strong className="text-[#d4a44c]">How it works:</strong> Each
          calendar month starts at Round 1 with all three siblings. Submit your
          Rock, Paper, or Scissors whenever you&apos;re online — moves stay
          secret until everyone in the round locks in. One outright winner takes
          the crown immediately; if 2 beat 1, the 2 winners play a final
          tiebreaker round; draws replay automatically. Once a champion is
          crowned, the arena closes until the 1st of next month!
        </div>
      </main>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 md:bottom-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#d4a44c]/50 bg-[#171b29] px-4 py-2.5 text-xs font-semibold text-[#f3cf82] shadow-2xl">
            <Check className="h-4 w-4 text-emerald-400" />
            {toast}
          </div>
        </div>
      )}

      <footer className="border-t border-[#d4a44c]/15 bg-[#0b0d13] py-5 text-center">
        <p className="font-[family-name:var(--font-display)] text-xs tracking-wide text-[#8c8275]">
          Holy Shit Squad &middot; Shit of the Month
        </p>
      </footer>
    </div>
  );
}
