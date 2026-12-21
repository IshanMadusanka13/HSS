"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Home, Images } from "lucide-react";

interface SiteNavProps {
  variant?: "dark" | "light";
}

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/books", label: "Shit Books", icon: BookOpen },
  { href: "/gallery", label: "Shit Gallery", icon: Images },
] as const;

export function SiteNav({ variant = "dark" }: SiteNavProps) {
  const pathname = usePathname();
  const isDark = variant === "dark";

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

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
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="group flex items-center gap-2.5">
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
            className="hidden items-center gap-1 md:flex"
          >
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide transition ${
                    active
                      ? isDark
                        ? "bg-gradient-to-r from-[#8c2332] to-[#a92b3d] text-[#fdfbf7] shadow-sm ring-1 ring-[#d4a44c]/40"
                        : "bg-[#8c2332] text-[#fdfbf7] shadow-xs"
                      : isDark
                        ? "text-[#d5cab8] hover:bg-white/8 hover:text-[#f5ebd8]"
                        : "text-[#6e645c] hover:bg-[#f5efe4] hover:text-[#241e1c]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </Link>
              );
            })}
          </nav>

          {/* Subtle mobile emblem on right */}
          <span
            className={`text-[10px] font-semibold uppercase tracking-[0.2em] md:hidden ${
              isDark ? "text-[#d4a44c]/85" : "text-[#8c2332]"
            }`}
          >
            {pathname.startsWith("/books")
              ? "Books"
              : pathname.startsWith("/gallery")
                ? "Gallery"
                : "Est. HSS"}
          </span>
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
        <div className="mx-auto grid max-w-md grid-cols-3 px-2 py-1.5">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition active:scale-95 ${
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
                  className={`h-[18px] w-[18px] ${
                    active ? "scale-105" : ""
                  }`}
                />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
