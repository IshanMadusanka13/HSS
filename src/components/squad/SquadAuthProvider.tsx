"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import {
  DEFAULT_SQUAD_MEMBERS,
  isValidSquadMemberId,
  SQUAD_COOKIE_NAME,
  SQUAD_STORAGE_KEY,
} from "@/lib/squad-constants";
import type { SquadMember, SquadMemberId } from "@/lib/types";

interface SquadAuthContextValue {
  hydrated: boolean;
  activeMemberId: SquadMemberId | null;
  activeMember: SquadMember | null;
  members: SquadMember[];
  logout: () => void;
  updateMemberLocal: (updated: SquadMember) => void;
  refreshMembers: () => Promise<void>;
}

const SquadAuthContext = createContext<SquadAuthContextValue | null>(null);

function writeMemberCookie(id: SquadMemberId | null) {
  if (typeof document === "undefined") return;
  if (id) {
    document.cookie = `${SQUAD_COOKIE_NAME}=${encodeURIComponent(id)}; path=/; max-age=31536000; SameSite=Lax`;
  } else {
    document.cookie = `${SQUAD_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
  }
}

function readMemberFromBrowser(): SquadMemberId | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = window.localStorage.getItem(SQUAD_STORAGE_KEY);
    if (isValidSquadMemberId(stored)) {
      return stored;
    }
  } catch {
    // Ignore storage access errors
  }

  try {
    const match = document.cookie.match(
      new RegExp(`(?:^|; )${SQUAD_COOKIE_NAME}=([^;]*)`)
    );
    const decoded = match ? decodeURIComponent(match[1]) : null;
    if (isValidSquadMemberId(decoded)) {
      return decoded;
    }
  } catch {
    // Ignore cookie errors
  }

  return null;
}

const REVEAL_SPARKLES = [
  { left: "16%", top: "24%", delay: "0.1s", size: "h-2 w-2" },
  { left: "82%", top: "22%", delay: "0.35s", size: "h-1.5 w-1.5" },
  { left: "12%", top: "68%", delay: "0.55s", size: "h-1.5 w-1.5" },
  { left: "86%", top: "66%", delay: "0.25s", size: "h-2 w-2" },
  { left: "28%", top: "82%", delay: "0.45s", size: "h-1.5 w-1.5" },
  { left: "72%", top: "80%", delay: "0.65s", size: "h-1.5 w-1.5" },
];

export function SquadAuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const [hydrated, setHydrated] = useState(false);
  const [activeMemberId, setActiveMemberId] = useState<SquadMemberId | null>(
    null
  );
  const [members, setMembers] = useState<SquadMember[]>(DEFAULT_SQUAD_MEMBERS);
  const [revealingMember, setRevealingMember] = useState<SquadMember | null>(
    null
  );
  const [exitingGate, setExitingGate] = useState(false);

  const fadeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finishTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refreshMembers = useCallback(async () => {
    try {
      const res = await fetch("/api/members", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as {
        ok?: boolean;
        members?: SquadMember[];
      };
      if (json.ok && Array.isArray(json.members) && json.members.length > 0) {
        setMembers(json.members);
      }
    } catch {
      // Keep default/current avatars if offline or request fails
    }
  }, []);

  useEffect(() => {
    const existing = readMemberFromBrowser();
    if (existing) {
      setActiveMemberId(existing);
      writeMemberCookie(existing);
    }
    setHydrated(true);
    void refreshMembers();
  }, [refreshMembers]);

  useEffect(() => {
    return () => {
      if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
      if (finishTimerRef.current) clearTimeout(finishTimerRef.current);
    };
  }, []);

  const handleSelectMember = useCallback(
    (member: SquadMember) => {
      if (revealingMember) return;

      // Always pick the freshest member object (in case avatars just finished loading)
      const latest =
        members.find((m) => m.id === member.id) ?? member;

      setRevealingMember(latest);
      setExitingGate(false);

      // Persist login state immediately so cookie is ready on homepage
      try {
        window.localStorage.setItem(SQUAD_STORAGE_KEY, latest.id);
      } catch {
        // Ignore storage errors
      }
      writeMemberCookie(latest.id);

      // Smooth fade-out just before the 3-second mark, then land on homepage
      fadeTimerRef.current = setTimeout(() => {
        setExitingGate(true);
      }, 2700);

      finishTimerRef.current = setTimeout(() => {
        setActiveMemberId(latest.id);
        setRevealingMember(null);
        setExitingGate(false);
        if (pathname !== "/") {
          router.push("/");
        }
      }, 3000);
    },
    [members, pathname, revealingMember, router]
  );

  const logout = useCallback(() => {
    if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
    if (finishTimerRef.current) clearTimeout(finishTimerRef.current);
    setRevealingMember(null);
    setExitingGate(false);
    setActiveMemberId(null);
    try {
      window.localStorage.removeItem(SQUAD_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    writeMemberCookie(null);
  }, []);

  const updateMemberLocal = useCallback((updated: SquadMember) => {
    setMembers((prev) =>
      prev.map((m) => (m.id === updated.id ? updated : m))
    );
  }, []);

  const activeMember = useMemo(
    () =>
      activeMemberId
        ? (members.find((m) => m.id === activeMemberId) ?? null)
        : null,
    [activeMemberId, members]
  );

  const isStudioRoute = pathname?.startsWith("/hss-studio") ?? false;
  const showGate = !isStudioRoute && (!hydrated || !activeMemberId || Boolean(revealingMember));

  const contextValue = useMemo<SquadAuthContextValue>(
    () => ({
      hydrated,
      activeMemberId,
      activeMember,
      members,
      logout,
      updateMemberLocal,
      refreshMembers,
    }),
    [
      hydrated,
      activeMemberId,
      activeMember,
      members,
      logout,
      updateMemberLocal,
      refreshMembers,
    ]
  );

  return (
    <SquadAuthContext.Provider value={contextValue}>
      {children}

      {showGate && (
        <div
          className={`fixed inset-0 z-[100] flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-[#090b10] px-5 py-10 text-[#f5ebd8] transition-opacity duration-300 ${
            exitingGate ? "opacity-0" : "opacity-100"
          }`}
        >
          {/* Minimal subtle ambient vignette */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(212,164,76,0.12)_0%,rgba(140,35,50,0.06)_38%,transparent_72%)]"
          />

          {!hydrated ? (
            /* Blank obsidian canvas until localStorage login state is checked */
            <div className="h-2 w-2 rounded-full bg-[#d4a44c]/40 animate-pulse" />
          ) : revealingMember ? (
            /* ============================================================
               3-SECOND ANIMATED PROFILE PICTURE REVEAL
               ============================================================ */
            <div className="relative z-10 flex w-full max-w-sm flex-col items-center text-center">
              {/* Floating sparkles */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-12"
              >
                {REVEAL_SPARKLES.map((s, idx) => (
                  <span
                    key={idx}
                    style={{
                      left: s.left,
                      top: s.top,
                      animationDelay: s.delay,
                    }}
                    className={`squad-sparkle absolute rounded-full bg-[#f3cf82] shadow-[0_0_12px_rgba(243,207,130,0.9)] ${s.size}`}
                  />
                ))}
              </div>

              {/* Dramatic Expanding Ring + Rotating Halo + Animated Portrait */}
              <div className="relative flex h-60 w-60 items-center justify-center sm:h-68 sm:w-68">
                {/* Shockwave pulse ring */}
                <div
                  aria-hidden="true"
                  className="squad-shockwave pointer-events-none absolute inset-3 rounded-full border-2 border-[#f3cf82]/70"
                />

                {/* Rotating gilded halo */}
                <div
                  aria-hidden="true"
                  className="squad-halo-spin pointer-events-none absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,rgba(212,164,76,0.85),rgba(140,35,50,0.45),rgba(243,207,130,0.9),rgba(140,35,50,0.35),rgba(212,164,76,0.85))] p-[3px] opacity-90 blur-[1px]"
                />

                {/* Soft warm glow behind portrait */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-4 rounded-full bg-[#d4a44c]/25 blur-2xl"
                />

                {/* Animated Profile Portrait */}
                <div className="squad-portrait-pop relative h-52 w-52 overflow-hidden rounded-full border-[3px] border-[#f3cf82] bg-[#141722] shadow-[0_20px_60px_rgba(0,0,0,0.85)] sm:h-60 sm:w-60">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={revealingMember.avatar_url}
                    alt={revealingMember.name}
                    className="h-full w-full object-cover"
                  />
                  {/* Shimmer sweep across portrait */}
                  <div
                    aria-hidden="true"
                    className="squad-shimmer pointer-events-none absolute inset-0"
                  />
                </div>
              </div>

              {/* Member Name & Entrance Label */}
              <div className="squad-text-rise mt-8 space-y-2">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#d4a44c]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Identity Confirmed
                  <Sparkles className="h-3.5 w-3.5" />
                </p>
                <h2 className="gold-title-gradient font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight sm:text-5xl">
                  {revealingMember.name}
                </h2>
                <p className="font-serif text-sm italic text-[#bfb4a2]">
                  Opening the Holy Shit Squad...
                </p>
              </div>

              {/* Smooth 3-Second Golden Progress Bar */}
              <div className="mt-7 h-1 w-48 overflow-hidden rounded-full bg-white/10">
                <div className="squad-progress-3s h-full rounded-full bg-gradient-to-r from-[#8c2332] via-[#d4a44c] to-[#f3cf82]" />
              </div>
            </div>
          ) : (
            /* ============================================================
               CLEAN BLANK GATE: "Who the Shit are You?" + 3 BUTTONS
               ============================================================ */
            <div className="relative z-10 flex w-full max-w-md flex-col items-center text-center">
              <h1 className="gold-title-gradient font-[family-name:var(--font-display)] text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
                Who the Shit are You?
              </h1>

              <div className="mt-10 flex w-full flex-col gap-3.5">
                {members.map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => handleSelectMember(member)}
                    className="group relative w-full overflow-hidden rounded-2xl border border-[#d4a44c]/35 bg-[#12151f] px-6 py-4 text-center font-[family-name:var(--font-display)] text-xl font-semibold tracking-wide text-[#f5ebd8] shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:border-[#f3cf82]/80 hover:bg-[#191d2c] hover:text-[#f3cf82] hover:shadow-[#d4a44c]/15 active:scale-[0.98]"
                  >
                    <span className="relative z-10">{member.name}</span>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#8c2332]/0 via-[#d4a44c]/10 to-[#8c2332]/0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </SquadAuthContext.Provider>
  );
}

export function useSquadAuth() {
  const ctx = useContext(SquadAuthContext);
  if (!ctx) {
    throw new Error("useSquadAuth must be used inside SquadAuthProvider");
  }
  return ctx;
}
