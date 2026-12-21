"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Film,
  Image as ImageIcon,
  Loader2,
  Play,
  X,
} from "lucide-react";
import { SiteNav } from "@/components/layout/SiteNav";
import type { GalleryMediaItem } from "@/lib/types";

interface AlbumViewerClientProps {
  albumId: string;
  albumTitle: string;
  totalCount: number;
  initialItems: GalleryMediaItem[];
  initialNextPageToken: string | null;
  initialError: string | null;
}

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

export function AlbumViewerClient({
  albumId,
  albumTitle,
  totalCount,
  initialItems,
  initialNextPageToken,
  initialError,
}: AlbumViewerClientProps) {
  const [items, setItems] = useState<GalleryMediaItem[]>(initialItems);
  const [nextPageToken, setNextPageToken] = useState<string | null>(
    initialNextPageToken
  );
  const [filter, setFilter] = useState<"all" | "photos" | "videos">("all");
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  const visibleItems = useMemo(() => {
    if (filter === "photos") return items.filter((i) => !i.isVideo);
    if (filter === "videos") return items.filter((i) => i.isVideo);
    return items;
  }, [items, filter]);

  const photoCount = useMemo(
    () => items.filter((i) => !i.isVideo).length,
    [items]
  );
  const videoCount = useMemo(
    () => items.filter((i) => i.isVideo).length,
    [items]
  );

  const activeItem =
    activeIndex !== null ? (visibleItems[activeIndex] ?? null) : null;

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
          idx !== null && idx < visibleItems.length - 1 ? idx + 1 : idx
        );
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, visibleItems.length]);

  async function handleLoadMore() {
    if (!nextPageToken || loadingMore) return;
    setLoadingMore(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/gallery/album/${encodeURIComponent(albumId)}?pageToken=${encodeURIComponent(nextPageToken)}`
      );
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Could not load more items.");
        return;
      }
      setItems((prev) => [...prev, ...(data.items as GalleryMediaItem[])]);
      setNextPageToken(data.nextPageToken ?? null);
    } catch {
      setError("Network error while loading more items.");
    } finally {
      setLoadingMore(false);
    }
  }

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
    } else if (delta < 0 && activeIndex < visibleItems.length - 1) {
      setActiveIndex(activeIndex + 1);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[#0e1017] pb-20 text-[#f5ebd8] md:pb-0">
      <SiteNav variant="dark" />

      <main className="mx-auto w-full max-w-6xl flex-1 px-3 pb-14 pt-5 sm:px-6 sm:pt-7">
        {/* Album Header */}
        <div className="mb-5 space-y-3 border-b border-[#d4a44c]/20 pb-4">
          <Link
            href="/gallery"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#d4a44c] transition hover:text-[#f3cf82]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Shit Gallery
          </Link>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#f5ebd8] sm:text-3xl">
                {albumTitle}
              </h1>
              <p className="mt-1 text-xs text-[#a99f91]">
                {totalCount > 0 ? totalCount : items.length}{" "}
                {(totalCount > 0 ? totalCount : items.length) === 1
                  ? "item"
                  : "items"}
                {videoCount > 0
                  ? ` · ${photoCount} photos, ${videoCount} videos loaded`
                  : ""}
              </p>
            </div>

            {items.length > 0 && videoCount > 0 && (
              <div className="inline-flex self-start rounded-full border border-[#d4a44c]/25 bg-[#161924] p-1 text-xs font-semibold">
                {(
                  [
                    { id: "all", label: `All (${items.length})` },
                    { id: "photos", label: `Photos (${photoCount})` },
                    { id: "videos", label: `Videos (${videoCount})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setFilter(tab.id);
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

        {error && (
          <div className="mb-5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
            Could not load some media right now. Please try refreshing in a
            moment.
          </div>
        )}

        {visibleItems.length === 0 ? (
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
              {visibleItems.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className="group relative aspect-square overflow-hidden rounded-xl border border-white/10 bg-[#181b26] focus:outline-none focus:ring-2 focus:ring-[#d4a44c]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`${item.baseUrl}=w600-h600-c`}
                    alt={item.description || item.filename}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 group-active:scale-95"
                  />

                  {item.isVideo && (
                    <>
                      <div className="absolute inset-0 bg-black/25 transition group-hover:bg-black/15" />
                      <span className="absolute inset-0 flex items-center justify-center">
                        <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/40 bg-black/55 text-white shadow-lg backdrop-blur-xs transition-transform group-hover:scale-110">
                          <Play className="ml-0.5 h-5 w-5 fill-white" />
                        </span>
                      </span>
                      <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#f3cf82] backdrop-blur-xs">
                        <Film className="h-3 w-3" />
                        Video
                      </span>
                    </>
                  )}
                </button>
              ))}
            </div>

            {nextPageToken && (
              <div className="mt-8 flex justify-center">
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={handleLoadMore}
                  className="inline-flex items-center gap-2 rounded-full border border-[#d4a44c]/40 bg-[#181b26] px-6 py-3 text-sm font-semibold text-[#f3cf82] shadow-md transition hover:border-[#d4a44c] hover:bg-[#1f2331] active:scale-95 disabled:opacity-60"
                >
                  {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
                  {loadingMore ? "Loading more..." : "Load More"}
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {/* Fullscreen Photo & Video Lightbox (Swipe + Arrow Navigation) */}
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
                {activeIndex + 1} / {visibleItems.length}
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
          <div className="relative flex flex-1 items-center justify-center overflow-hidden p-3 sm:p-8">
            {activeIndex > 0 && (
              <button
                type="button"
                onClick={() => setActiveIndex(activeIndex - 1)}
                className="absolute left-2 z-10 hidden h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white backdrop-blur-xs transition hover:bg-black/80 sm:flex"
                aria-label="Previous item"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            )}

            {activeItem.isVideo ? (
              <video
                key={activeItem.id}
                src={`/api/gallery/video/${encodeURIComponent(activeItem.id)}`}
                poster={`${activeItem.baseUrl}=w1080`}
                controls
                playsInline
                autoPlay
                preload="metadata"
                className="max-h-[78dvh] max-w-full rounded-xl bg-black shadow-2xl"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={activeItem.id}
                src={`${activeItem.baseUrl}=w2048`}
                alt={activeItem.description || activeItem.filename}
                referrerPolicy="no-referrer"
                className="max-h-[80dvh] max-w-full rounded-lg object-contain shadow-2xl"
              />
            )}

            {activeIndex < visibleItems.length - 1 && (
              <button
                type="button"
                onClick={() => setActiveIndex(activeIndex + 1)}
                className="absolute right-2 z-10 hidden h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white backdrop-blur-xs transition hover:bg-black/80 sm:flex"
                aria-label="Next item"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            )}
          </div>

          {/* Bottom Caption + Mobile Prev/Next Bar */}
          <div
            className="border-t border-white/10 px-4 py-3"
            style={{
              paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))",
            }}
          >
            {activeItem.description && (
              <p className="mb-2.5 text-center font-serif text-xs italic text-white/80">
                {activeItem.description}
              </p>
            )}
            <div className="mx-auto flex max-w-xs items-center justify-between gap-4 sm:hidden">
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
                disabled={activeIndex >= visibleItems.length - 1}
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
