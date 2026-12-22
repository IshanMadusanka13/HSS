"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Play,
  X,
} from "lucide-react";
import { SiteNav } from "@/components/layout/SiteNav";
import type { GalleryMediaItem } from "@/lib/types";

interface AlbumViewerClientProps {
  albumTitle: string;
  albumShareUrl: string;
  totalCount: number;
  allItems: GalleryMediaItem[];
  initialError: string | null;
}

const PAGE_SIZE = 48;

function formatCreationDate(iso?: string): string {
  if (!iso) return "";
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

function formatDuration(ms?: number): string {
  if (!ms || ms <= 0) return "";
  const totalSec = Math.round(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function AlbumViewerClient({
  albumTitle,
  albumShareUrl,
  totalCount,
  allItems,
  initialError,
}: AlbumViewerClientProps) {
  const [filter, setFilter] = useState<"all" | "photos" | "videos">("all");
  const [visibleLimit, setVisibleLimit] = useState<number>(PAGE_SIZE);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  const photoCount = useMemo(
    () => allItems.filter((i) => !i.isVideo).length,
    [allItems]
  );
  const videoCount = useMemo(
    () => allItems.filter((i) => i.isVideo).length,
    [allItems]
  );

  const filteredItems = useMemo(() => {
    if (filter === "photos") return allItems.filter((i) => !i.isVideo);
    if (filter === "videos") return allItems.filter((i) => i.isVideo);
    return allItems;
  }, [allItems, filter]);

  const displayedItems = useMemo(
    () => filteredItems.slice(0, visibleLimit),
    [filteredItems, visibleLimit]
  );

  const remainingCount = Math.max(0, filteredItems.length - displayedItems.length);
  const activeItem =
    activeIndex !== null ? (filteredItems[activeIndex] ?? null) : null;

  // Keyboard navigation inside lightbox
  useEffect(() => {
    if (activeIndex === null) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setActiveIndex(null);
      } else if (e.key === "ArrowLeft") {
        setActiveIndex((idx) => (idx !== null && idx > 0 ? idx - 1 : idx));
      } else if (e.key === "ArrowRight") {
        setActiveIndex((idx) =>
          idx !== null && idx < filteredItems.length - 1 ? idx + 1 : idx
        );
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, filteredItems.length]);

  function handleTouchStart(e: React.TouchEvent) {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (touchStartXRef.current === null || activeIndex === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;

    if (Math.abs(delta) < 55) return;
    if (delta > 0 && activeIndex > 0) {
      setActiveIndex(activeIndex - 1);
    } else if (delta < 0 && activeIndex < filteredItems.length - 1) {
      setActiveIndex(activeIndex + 1);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[#0e1017] pb-20 text-[#f5ebd8] md:pb-0">
      <SiteNav variant="dark" />

      <main className="mx-auto w-full max-w-6xl flex-1 px-3 pb-14 pt-5 sm:px-6 sm:pt-7">
        {/* Album Header */}
        <div className="mb-5 space-y-3 border-b border-[#d4a44c]/20 pb-4">
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/gallery"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#d4a44c] transition hover:text-[#f3cf82]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Shit Gallery
            </Link>

            <a
              href={albumShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-[#d4a44c]/30 bg-white/5 px-3 py-1 text-[11px] font-semibold text-[#f3cf82] transition hover:border-[#d4a44c]/60 hover:bg-white/10"
            >
              Google Photos
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#f5ebd8] sm:text-3xl">
                {albumTitle}
              </h1>
              <p className="mt-1 text-xs text-[#a99f91]">
                {totalCount > 0 ? totalCount : allItems.length}{" "}
                {(totalCount > 0 ? totalCount : allItems.length) === 1
                  ? "item"
                  : "items"}
                {videoCount > 0
                  ? ` · ${photoCount} photos, ${videoCount} videos`
                  : ""}
              </p>
            </div>

            {allItems.length > 0 && videoCount > 0 && (
              <div className="inline-flex self-start rounded-full border border-[#d4a44c]/25 bg-[#161924] p-1 text-xs font-semibold">
                {(
                  [
                    { id: "all", label: `All (${allItems.length})` },
                    { id: "photos", label: `Photos (${photoCount})` },
                    { id: "videos", label: `Videos (${videoCount})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setFilter(tab.id);
                      setVisibleLimit(PAGE_SIZE);
                      setActiveIndex(null);
                    }}
                    className={`rounded-full px-3 py-1 transition ${
                      filter === tab.id
                        ? "bg-[#8c2332] text-[#fdfbf7]"
                        : "text-[#b8ae9f] hover:text-[#f5ebd8]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {initialError && (
          <div className="mb-5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
            Could not load photos directly right now. You can still{" "}
            <a
              href={albumShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline"
            >
              open this album in Google Photos
            </a>
            .
          </div>
        )}

        {displayedItems.length === 0 ? (
          <div className="mx-auto my-12 max-w-sm rounded-2xl border border-[#d4a44c]/20 bg-[#151822] px-6 py-12 text-center">
            <ImageIcon className="mx-auto h-9 w-9 text-[#6b655c]" />
            <p className="mt-3 font-[family-name:var(--font-display)] text-lg font-semibold text-[#f5ebd8]">
              No items to display
            </p>
            <p className="mt-1 text-xs text-[#a99f91]">
              {filter !== "all"
                ? "Try switching back to All items."
                : "This album doesn't have any viewable items right now."}
            </p>
          </div>
        ) : (
          <>
            {/* Mobile-First Edge-Tight Media Grid */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 md:grid-cols-4">
              {displayedItems.map((item, idx) => {
                const durationLabel = formatDuration(item.durationMs);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className="group relative aspect-square overflow-hidden rounded-xl border border-white/10 bg-[#181b26] focus:outline-none focus:ring-2 focus:ring-[#d4a44c]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`${item.baseUrl}=w600-h600-c`}
                      alt={`${albumTitle} — ${item.isVideo ? "video" : "photo"} ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 group-active:scale-95"
                    />

                    {item.isVideo && (
                      <>
                        <div className="absolute inset-0 bg-black/28 transition group-hover:bg-black/15" />
                        <span className="absolute inset-0 flex items-center justify-center">
                          <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/45 bg-black/60 text-white shadow-lg backdrop-blur-xs transition-transform group-hover:scale-110">
                            <Play className="ml-0.5 h-5 w-5 fill-white" />
                          </span>
                        </span>
                        <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#f3cf82] backdrop-blur-xs">
                          <Film className="h-3 w-3" />
                          {durationLabel || "Video"}
                        </span>
                      </>
                    )}
                  </button>
                );
              })}
            </div>

            {remainingCount > 0 && (
              <div className="mt-8 flex justify-center">
                <button
                  type="button"
                  onClick={() => setVisibleLimit((n) => n + PAGE_SIZE)}
                  className="inline-flex items-center gap-2 rounded-full border border-[#d4a44c]/40 bg-[#181b26] px-6 py-3 text-sm font-semibold text-[#f3cf82] shadow-md transition hover:border-[#d4a44c] hover:bg-[#1f2331] active:scale-95"
                >
                  Load More ({remainingCount} remaining)
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {/* Fullscreen Lightbox: Photos in-site + Videos launch natively in Google Photos */}
      {activeItem && activeIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white backdrop-blur-sm"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Lightbox Top Bar */}
          <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#f3cf82]">
                {activeIndex + 1} / {filteredItems.length}
                {activeItem.isVideo ? " · Video" : " · Photo"}
              </p>
              {activeItem.creationTime && (
                <p className="truncate text-[11px] text-white/60">
                  {formatCreationDate(activeItem.creationTime)}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setActiveIndex(null)}
              className="rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20"
              aria-label="Close viewer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Media Stage */}
          <div className="relative flex flex-1 items-center justify-center overflow-hidden p-4 sm:p-8">
            {activeIndex > 0 && (
              <button
                type="button"
                onClick={() => setActiveIndex(activeIndex - 1)}
                className="absolute left-3 z-10 hidden h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white backdrop-blur-xs transition hover:bg-black/80 sm:flex"
                aria-label="Previous item"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            )}

            {activeItem.isVideo ? (
              /* Large Video Card — Streams cleanly in Google Photos adaptive player */
              <div className="relative flex max-w-lg flex-col items-center overflow-hidden rounded-2xl border border-[#d4a44c]/35 bg-[#141722] shadow-2xl">
                <div className="relative w-full">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`${activeItem.baseUrl}=w1200`}
                    alt="Video preview"
                    referrerPolicy="no-referrer"
                    className="max-h-[55dvh] w-full object-contain bg-black"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141722] via-black/25 to-transparent" />
                  <a
                    href={activeItem.googlePhotosUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute inset-0 flex items-center justify-center"
                    aria-label="Play video in Google Photos"
                  >
                    <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#f3cf82] bg-[#8c2332]/90 text-white shadow-2xl transition-transform hover:scale-110 active:scale-95">
                      <Play className="ml-1 h-7 w-7 fill-white" />
                    </span>
                  </a>
                </div>

                <div className="w-full p-5 text-center">
                  <p className="font-[family-name:var(--font-display)] text-base font-semibold text-[#f5ebd8]">
                    HD Video{" "}
                    {activeItem.durationMs
                      ? `(${formatDuration(activeItem.durationMs)})`
                      : ""}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-white/65">
                    Streams smoothly at full quality in Google Photos without
                    heavy buffering on mobile data.
                  </p>
                  <a
                    href={activeItem.googlePhotosUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#8c2332] to-[#a92b3d] px-5 py-3 text-sm font-semibold text-white shadow-md transition active:scale-[0.98]"
                  >
                    <Play className="h-4 w-4 fill-white" />
                    Watch Video in Google Photos
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              </div>
            ) : (
              /* High-Res In-Site Photo Viewer */
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={activeItem.id}
                src={`${activeItem.baseUrl}=w1800`}
                alt={`${albumTitle} photo ${activeIndex + 1}`}
                referrerPolicy="no-referrer"
                className="max-h-[80dvh] max-w-full rounded-lg object-contain shadow-2xl"
              />
            )}

            {activeIndex < filteredItems.length - 1 && (
              <button
                type="button"
                onClick={() => setActiveIndex(activeIndex + 1)}
                className="absolute right-3 z-10 hidden h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white backdrop-blur-xs transition hover:bg-black/80 sm:flex"
                aria-label="Next item"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            )}
          </div>

          {/* Mobile Prev / Next Footer */}
          <div
            className="border-t border-white/10 px-4 py-3 sm:hidden"
            style={{
              paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))",
            }}
          >
            <div className="mx-auto flex max-w-xs items-center justify-between gap-4">
              <button
                type="button"
                disabled={activeIndex === 0}
                onClick={() => setActiveIndex(activeIndex - 1)}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/8 py-2.5 text-xs font-semibold text-white disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4" />
                Prev
              </button>
              <button
                type="button"
                disabled={activeIndex >= filteredItems.length - 1}
                onClick={() => setActiveIndex(activeIndex + 1)}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/8 py-2.5 text-xs font-semibold text-white disabled:opacity-30"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
