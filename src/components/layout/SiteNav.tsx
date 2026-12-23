"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Crown, Home, Images, LogOut, Quote, Users } from "lucide-react";
import { useSquadAuth } from "@/components/squad/SquadAuthProvider";

interface SiteNavProps {
  variant?: "dark" | "light";
}

const NAV_ITEMS = [
  { href: "/", label: "Home", compactLabel: "Home", mobileLabel: "Home", icon: Home },
  { href: "/books", label: "Shit Books", compactLabel: "Books", mobileLabel: "Books", icon: BookOpen },
  { href: "/gallery", label: "Shit Gallery", compactLabel: "Gallery", mobileLabel: "Gallery", icon: Images },
  { href: "/quotes", label: "Shit Quotes", compactLabel: "Quotes", mobileLabel: "Quotes", icon: Quote },
  { href: "/shit-of-the-month", label: "Shit of the Month", compactLabel: "Crown", mobileLabel: "Crown", icon: Crown },
  { href: "/members", label: "Shit Members", compactLabel: "Members", mobileLabel: "Members", icon: Users },
] as const;

export function SiteNav({ variant = "dark" }: SiteNavProps) {
  const pathname = usePathname();
  const isDark = variant === "dark";
  const { activeMember, logout } = useSquadAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  useEffect(() => {
    if (!menuOpen) return;
    function onDocClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [menuOpen]);

  return (
    <>
      {/* Top Compact Sticky Header */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors ${
          isDark
            ? "border-[#d4a44c]/20 bg-[#0e1017]/88 text-[#f5ebd8]"
            : "border-[#e2d9c8]/90 bg-[#fdfbf7]/92 text-[#241e1c]"
        }`}
      >
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <Link href="/" className="group flex shrink-0 items-center gap-2.5">
            <span className="relative h-9 w-9 overflow-hidden rounded-full border border-[#d4a44c]/70 shadow-sm ring-2 ring-[#8c2332]/25 transition-transform group-active:scale-95">
              <Image
                src="/logo.jpg"
                alt="Holy Shit Squad Logo"
                fill
                sizes="36px"
                priority
                className="object-cover"
              />
            </span>
            <span className="font-[family-name:var(--font-display)] text-base font-bold tracking-tight sm:text-lg">
              Holy Shit Squad
            </span>
          </Link>

          {/* Desktop / Tablet Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-0.5 md:flex lg:gap-1"
          >
            {NAV_ITEMS.map(({ href, label, compactLabel, icon: Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-semibold tracking-wide transition xl:px-3.5 ${
                    active
                      ? isDark
                        ? "bg-gradient-to-r from-[#8c2332] to-[#a92b3d] text-[#fdfbf7] shadow-sm ring-1 ring-[#d4a44c]/40"
                        : "bg-[#8c2332] text-[#fdfbf7] shadow-xs"
                      : isDark
                        ? "text-[#d5cab8] hover:bg-white/8 hover:text-[#f5ebd8]"
                        : "text-[#6e645c] hover:bg-[#f5efe4] hover:text-[#241e1c]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="xl:hidden">{compactLabel}</span>
                  <span className="hidden xl:inline">{label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Logged-in Squad Member Pill + Switcher */}
          {activeMember ? (
            <div ref={menuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className={`flex items-center gap-2 rounded-full border p-0.5 pr-2.5 transition active:scale-95 ${
                  isDark
                    ? "border-[#d4a44c]/40 bg-white/5 text-[#f3cf82] hover:border-[#f3cf82]/75 hover:bg-white/10"
                    : "border-[#d6c7aa] bg-[#f5efe4] text-[#241e1c] hover:border-[#8c2332]/40"
                }`}
                aria-label={`Logged in as ${activeMember.name}`}
              >
                <span className="h-7 w-7 overflow-hidden rounded-full border border-[#d4a44c]/70 bg-[#141722]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activeMember.avatar_url}
                    alt={activeMember.name}
                    className="h-full w-full object-cover"
                  />
                </span>
                <span className="max-w-[96px] truncate text-[11px] font-semibold">
                  {activeMember.name}
                </span>
              </button>

              {menuOpen && (
                <div
                  className={`absolute right-0 mt-2 w-48 overflow-hidden rounded-2xl border p-1.5 shadow-2xl ${
                    isDark
                      ? "border-[#d4a44c]/30 bg-[#141722] text-[#f5ebd8]"
                      : "border-[#e2d9c8] bg-[#fdfbf7] text-[#241e1c]"
                  }`}
                >
                  <Link
                    href="/members"
                    onClick={() => setMenuOpen(false)}
                    className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                      isDark ? "hover:bg-white/10" : "hover:bg-[#f5efe4]"
                    }`}
                  >
                    <Users className="h-3.5 w-3.5 text-[#d4a44c]" />
                    My Profile &amp; Members
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      logout();
                    }}
                    className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                      isDark
                        ? "text-red-300 hover:bg-red-500/15"
                        : "text-[#8c2332] hover:bg-[#8c2332]/10"
                    }`}
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Switch Shit
                  </button>
                </div>
              )}
            </div>
          ) : (
            <span
              className={`text-[10px] font-semibold uppercase tracking-[0.2em] md:hidden ${
                isDark ? "text-[#d4a44c]/85" : "text-[#8c2332]"
              }`}
            >
              Est. HSS
            </span>
          )}
        </div>
      </header>

      {/* Mobile One-Thumb Bottom Navigation Dock */}
      <nav
        aria-label="Mobile navigation"
        className={`fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-xl md:hidden ${
          isDark
            ? "border-[#d4a44c]/20 bg-[#0e1017]/94 text-[#f5ebd8]"
            : "border-[#e2d9c8] bg-[#fdfbf7]/95 text-[#241e1c]"
        }`}
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="mx-auto grid max-w-md grid-cols-6 px-0.5 py-1.5">
          {NAV_ITEMS.map(({ href, mobileLabel, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[9.5px] font-semibold transition active:scale-95 ${
                  active
                    ? isDark
                      ? "bg-[#8c2332]/25 text-[#f3cf82]"
                      : "bg-[#8c2332]/10 text-[#8c2332]"
                    : isDark
                      ? "text-[#a99f91]"
                      : "text-[#6e645c]"
                }`}
              >
                <Icon
                  className={`h-[17px] w-[17px] ${
                    active ? "scale-105" : ""
                  }`}
                />
                <span>{mobileLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
