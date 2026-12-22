"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  Loader2,
  Plus,
  Quote,
  Trash2,
  User,
  X,
} from "lucide-react";
import { addQuoteAction, deleteQuoteAction } from "@/actions/squad";
import { SiteNav } from "@/components/layout/SiteNav";
import { useSquadAuth } from "@/components/squad/SquadAuthProvider";
import { QUOTE_SPEAKER_OPTIONS } from "@/lib/squad-constants";
import type { QuoteSpeakerType, SquadMember, SquadQuote } from "@/lib/types";

interface QuotesClientProps {
  initialQuotes: SquadQuote[];
  initialMembers: SquadMember[];
  needsSetup: boolean;
}

function formatQuoteDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export function QuotesClient({
  initialQuotes,
  initialMembers,
  needsSetup,
}: QuotesClientProps) {
  const { members: contextMembers } = useSquadAuth();
  const members = contextMembers.length > 0 ? contextMembers : initialMembers;

  const [quotes, setQuotes] = useState<SquadQuote[]>(initialQuotes);
  const [filter, setFilter] = useState<"All" | QuoteSpeakerType>("All");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [quoteText, setQuoteText] = useState("");
  const [speakerType, setSpeakerType] = useState<QuoteSpeakerType>("Elder Shit");
  const [otherName, setOtherName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const avatarByMemberName = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of members) {
      map.set(m.name, m.avatar_url);
    }
    return map;
  }, [members]);

  const filteredQuotes = useMemo(() => {
    if (filter === "All") return quotes;
    return quotes.filter((q) => q.speaker_type === filter);
  }, [quotes, filter]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  }

  function openModal() {
    setFormError(null);
    setQuoteText("");
    setSpeakerType("Elder Shit");
    setOtherName("");
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!quoteText.trim()) {
      setFormError("Please enter the quote.");
      return;
    }

    if (speakerType === "Other" && !otherName.trim()) {
      setFormError("Please specify who said it.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await addQuoteAction({
        quote: quoteText,
        speakerType,
        otherName: speakerType === "Other" ? otherName : undefined,
      });

      if (!res.ok || !res.data) {
        setFormError(res.error ?? "Could not save quote.");
        return;
      }

      setQuotes((prev) => [res.data!, ...prev]);
      setModalOpen(false);
      setFilter("All");
      showToast("Quote immortalized!");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(q: SquadQuote) {
    const ok = window.confirm(`Delete this quote by ${q.speaker_name}?`);
    if (!ok) return;

    setDeletingId(q.id);
    try {
      const res = await deleteQuoteAction(q.id);
      if (res.ok) {
        setQuotes((prev) => prev.filter((item) => item.id !== q.id));
        showToast("Quote removed");
      }
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[#0e1017] pb-20 text-[#f5ebd8] md:pb-0">
      <SiteNav variant="dark" />

      <main className="relative mx-auto w-full max-w-5xl flex-1 px-4 pb-14 pt-6 sm:px-6 sm:pt-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(ellipse_at_top,rgba(212,164,76,0.13),transparent_70%)]"
        />

        {/* Header + Add Quote Button */}
        <div className="relative mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#d4a44c]/20 pb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#d4a44c]">
              Hall of Fame &amp; Shame
            </p>
            <h1 className="mt-0.5 font-[family-name:var(--font-display)] text-2xl font-bold text-[#f5ebd8] sm:text-3xl">
              Shit Quotes
            </h1>
          </div>

          <button
            type="button"
            onClick={openModal}
            className="inline-flex items-center gap-2 rounded-full border border-[#e5b864]/50 bg-gradient-to-b from-[#a3293a] to-[#7d1d2b] px-4 py-2 text-xs font-semibold text-[#fff9ee] shadow-lg shadow-[#8c2332]/25 transition hover:brightness-110 active:scale-95 sm:px-5 sm:py-2.5 sm:text-sm"
          >
            <Plus className="h-4 w-4 text-[#f3cf82]" />
            Add Quote
          </button>
        </div>

        {needsSetup && (
          <div className="relative mb-6 flex items-start gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div>
              Run{" "}
              <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-amber-100">
                supabase/ChangeSet03.sql
              </code>{" "}
              in your Supabase Dashboard &rarr; SQL Editor to activate the Shit
              Quotes wall.
            </div>
          </div>
        )}

        {/* Speaker Filter Pills */}
        {quotes.length > 0 && (
          <div className="relative mb-6 flex flex-wrap items-center gap-2">
            {(["All", ...QUOTE_SPEAKER_OPTIONS] as const).map((tab) => {
              const count =
                tab === "All"
                  ? quotes.length
                  : quotes.filter((q) => q.speaker_type === tab).length;
              const active = filter === tab;

              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "border border-[#f3cf82]/50 bg-[#8c2332] text-[#fff9ee] shadow-sm"
                      : "border border-[#d4a44c]/20 bg-[#151822] text-[#b8ae9f] hover:border-[#d4a44c]/45 hover:text-[#f5ebd8]"
                  }`}
                >
                  {tab}{" "}
                  <span className="ml-1 opacity-70">{count}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Quotes Wall */}
        {filteredQuotes.length === 0 ? (
          <div className="relative mx-auto my-14 max-w-sm rounded-2xl border border-[#d4a44c]/20 bg-[#151822] px-6 py-12 text-center shadow-lg">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#d4a44c]/30 bg-[#8c2332]/20 text-[#f3cf82]">
              <Quote className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-[family-name:var(--font-display)] text-xl font-semibold text-[#f5ebd8]">
              {quotes.length === 0
                ? "No quotes logged yet"
                : `No quotes from ${filter} yet`}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#a99f91]">
              Someone in the squad is bound to say something iconic. Capture it
              before it&apos;s forgotten!
            </p>
            <button
              type="button"
              onClick={openModal}
              className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-[#d4a44c]/45 bg-[#1b1f2e] px-4 py-2 text-xs font-semibold text-[#f3cf82] transition hover:border-[#f3cf82] hover:bg-[#22273a]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add the first quote
            </button>
          </div>
        ) : (
          <div className="relative grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredQuotes.map((item) => {
              const speakerAvatar = avatarByMemberName.get(item.speaker_name);
              const dateLabel = formatQuoteDate(item.created_at);

              return (
                <article
                  key={item.id}
                  className="group relative flex flex-col justify-between rounded-[22px] border border-[#d4a44c]/25 bg-gradient-to-br from-[#171b27] via-[#141722] to-[#11131c] p-6 shadow-xl transition hover:border-[#d4a44c]/50"
                >
                  {/* Decorative faint quote watermark */}
                  <Quote
                    aria-hidden="true"
                    className="pointer-events-none absolute right-5 top-5 h-9 w-9 text-[#d4a44c]/10"
                  />

                  {/* Quote inside double quotes */}
                  <blockquote className="relative z-10 pr-6 font-serif text-lg italic leading-relaxed text-[#f7efe0] sm:text-xl">
                    &ldquo;{item.quote}&rdquo;
                  </blockquote>

                  {/* Speaker attribution below quote */}
                  <div className="relative z-10 mt-6 flex items-center justify-between gap-3 border-t border-[#d4a44c]/15 pt-4">
                    <div className="flex min-w-0 items-center gap-3">
                      {speakerAvatar ? (
                        <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-[#d4a44c]/55 bg-[#0e1017]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={speakerAvatar}
                            alt={item.speaker_name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#d4a44c]/35 bg-[#1e2334] text-[#d4a44c]">
                          <User className="h-4 w-4" />
                        </div>
                      )}

                      <div className="min-w-0">
                        <p className="truncate font-[family-name:var(--font-display)] text-sm font-bold text-[#f3cf82] sm:text-base">
                          &mdash; {item.speaker_name}
                        </p>
                        {(dateLabel || item.added_by) && (
                          <p className="truncate text-[11px] text-[#8d8477]">
                            {dateLabel}
                            {item.added_by ? ` · added by ${item.added_by}` : ""}
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={deletingId === item.id}
                      onClick={() => handleDelete(item)}
                      aria-label="Delete quote"
                      title="Delete quote"
                      className="rounded-lg p-1.5 text-[#70685d] opacity-70 transition hover:bg-red-500/15 hover:text-red-300 hover:opacity-100 disabled:opacity-40"
                    >
                      {deletingId === item.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Add Quote Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) {
              setModalOpen(false);
            }
          }}
        >
          <div className="w-full max-w-md overflow-hidden rounded-[24px] border border-[#d4a44c]/40 bg-[#141722] text-[#f5ebd8] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#d4a44c]/20 px-5 py-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#d4a44c]">
                  Immortalize It
                </p>
                <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#f5ebd8]">
                  Add a Shit Quote
                </h2>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded-full bg-white/8 p-2 text-[#c5b9a6] transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-5">
              {formError && (
                <div className="rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
                  {formError}
                </div>
              )}

              <div>
                <label
                  htmlFor="quote-input"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#d4a44c]"
                >
                  The Quote
                </label>
                <textarea
                  id="quote-input"
                  rows={4}
                  required
                  value={quoteText}
                  onChange={(e) => setQuoteText(e.target.value)}
                  placeholder="Type what was said (no need to add quotation marks)..."
                  className="w-full resize-none rounded-xl border border-[#d4a44c]/25 bg-[#0e1017] px-3.5 py-3 font-serif text-base text-[#f5ebd8] placeholder-[#6f685e] outline-none transition focus:border-[#f3cf82] focus:ring-2 focus:ring-[#d4a44c]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="speaker-select"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#d4a44c]"
                >
                  Who Said It?
                </label>
                <select
                  id="speaker-select"
                  value={speakerType}
                  onChange={(e) =>
                    setSpeakerType(e.target.value as QuoteSpeakerType)
                  }
                  className="w-full rounded-xl border border-[#d4a44c]/25 bg-[#0e1017] px-3.5 py-3 text-base text-[#f5ebd8] outline-none transition focus:border-[#f3cf82] focus:ring-2 focus:ring-[#d4a44c]/20 sm:text-sm"
                >
                  {QUOTE_SPEAKER_OPTIONS.map((option) => (
                    <option
                      key={option}
                      value={option}
                      className="bg-[#141722] text-[#f5ebd8]"
                    >
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              {speakerType === "Other" && (
                <div>
                  <label
                    htmlFor="other-speaker-name"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#d4a44c]"
                  >
                    Specify Name
                  </label>
                  <input
                    id="other-speaker-name"
                    type="text"
                    required
                    value={otherName}
                    onChange={(e) => setOtherName(e.target.value)}
                    placeholder="Enter person's name..."
                    className="w-full rounded-xl border border-[#d4a44c]/25 bg-[#0e1017] px-3.5 py-2.5 text-base text-[#f5ebd8] placeholder-[#6f685e] outline-none transition focus:border-[#f3cf82] focus:ring-2 focus:ring-[#d4a44c]/20 sm:text-sm"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-[#c5b9a6] transition hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#e5b864]/50 bg-gradient-to-b from-[#a3293a] to-[#7d1d2b] px-5 py-2.5 text-xs font-semibold text-[#fff9ee] shadow-md transition hover:brightness-110 disabled:opacity-55"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4 text-[#f3cf82]" />
                  )}
                  Save Quote
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Toast */}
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
          Holy Shit Squad &middot; Shit Quotes
        </p>
      </footer>
    </div>
  );
}
