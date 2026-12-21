"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  List,
  Minus,
  Plus,
  Type,
  X,
} from "lucide-react";
import { FeedbackCard } from "@/components/reader/FeedbackCard";
import type { Book, Chapter } from "@/lib/types";

type ReaderTheme = "paper" | "sepia" | "night";

interface BookReaderClientProps {
  book: Book;
  chapters: Chapter[];
  initialChapterId?: string;
}

const PREFS_KEY = "hss-reader-prefs-v1";

export function BookReaderClient({
  book,
  chapters,
  initialChapterId,
}: BookReaderClientProps) {
  const [activeIndex, setActiveIndex] = useState<number>(() => {
    if (!initialChapterId) return 0;
    const found = chapters.findIndex((c) => c.id === initialChapterId);
    return found >= 0 ? found : 0;
  });

  const [theme, setTheme] = useState<ReaderTheme>("paper");
  const [fontSize, setFontSize] = useState<number>(17);
  const [drawer, setDrawer] = useState<"chapters" | "appearance" | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{
    url: string;
    caption?: string;
  } | null>(null);
  const [scrollProgress, setScrollProgress] = useState<number>(0);

  // Restore saved reader preferences
  useEffect(() => {
    try {
      const saved = localStorage.getItem(PREFS_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved) as {
        theme?: ReaderTheme;
        fontSize?: number;
      };
      if (
        parsed.theme === "paper" ||
        parsed.theme === "sepia" ||
        parsed.theme === "night"
      ) {
        setTheme(parsed.theme);
      }
      if (
        typeof parsed.fontSize === "number" &&
        parsed.fontSize >= 14 &&
        parsed.fontSize <= 24
      ) {
        setFontSize(parsed.fontSize);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Persist reader preferences
  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ theme, fontSize }));
    } catch {
      // Ignore storage errors
    }
  }, [theme, fontSize]);

  // Reading scroll progress bar
  useEffect(() => {
    function updateProgress() {
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setScrollProgress(0);
        return;
      }
      setScrollProgress(Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100)));
    }

    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    return () => window.removeEventListener("scroll", updateProgress);
  }, [activeIndex]);

  const currentChapter = chapters[activeIndex] ?? null;
  const prevChapter = activeIndex > 0 ? chapters[activeIndex - 1] : null;
  const nextChapter =
    activeIndex < chapters.length - 1 ? chapters[activeIndex + 1] : null;

  function goToChapter(index: number) {
    if (index < 0 || index >= chapters.length) return;
    setActiveIndex(index);
    setDrawer(null);
    const target = chapters[index];
    if (target && typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("ch", target.id);
      window.history.replaceState({}, "", url.toString());
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  return (
    <div
      data-reader-theme={theme}
      className="flex min-h-dvh flex-col bg-[var(--r-desk)] text-[var(--r-ink)] transition-colors duration-200"
    >
      {/* Slim Sticky Mobile-First Reader Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--r-border)] bg-[var(--r-page)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-13 max-w-3xl items-center justify-between gap-2 px-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-1.5">
            <Link
              href="/books"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[var(--r-ink)] transition hover:bg-[var(--r-surface)] active:scale-95"
              aria-label="Back to Shit Books"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <span className="truncate font-[family-name:var(--font-display)] text-sm font-semibold text-[var(--r-ink)] sm:text-base">
              {book.title}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() =>
                setDrawer((curr) =>
                  curr === "appearance" ? null : "appearance"
                )
              }
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-[var(--r-border)] bg-[var(--r-surface)] px-2.5 text-xs font-semibold text-[var(--r-ink)] active:scale-95"
              aria-label="Reading theme and text size"
            >
              <Type className="h-3.5 w-3.5" />
              <span>Aa</span>
            </button>

            {chapters.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setDrawer((curr) =>
                    curr === "chapters" ? null : "chapters"
                  )
                }
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--r-border)] bg-[var(--r-surface)] px-3 text-xs font-semibold text-[var(--r-ink)] active:scale-95"
                aria-label="Open chapter list"
              >
                <List className="h-3.5 w-3.5" />
                <span>Chapters</span>
              </button>
            )}
          </div>
        </div>

        {/* Reading progress hairline */}
        <div className="h-[2px] w-full bg-transparent">
          <div
            className="h-full bg-[var(--r-accent)] transition-[width] duration-150"
            style={{ width: `${scrollProgress}%` }}
          />
        </div>
      </header>

      {/* Main Book Reading Canvas */}
      <main className="mx-auto w-full max-w-[760px] flex-1 md:px-6 md:py-8">
        {!currentChapter ? (
          /* Book Cover Splash when no chapters are published yet */
          <div className="book-page-canvas px-6 py-12 text-center sm:px-12 sm:py-16">
            <div className="mx-auto w-44 pr-2">
              <div className="book-cover-3d relative aspect-[2/3] w-full overflow-hidden">
                <Image
                  src={book.cover_image_url}
                  alt={book.title}
                  fill
                  priority
                  sizes="180px"
                  className="object-cover"
                />
              </div>
            </div>
            <h1 className="mt-6 font-[family-name:var(--font-display)] text-2xl font-bold text-[var(--r-ink)] sm:text-3xl">
              {book.title}
            </h1>
            {book.description && (
              <p className="mx-auto mt-3 max-w-md font-serif text-sm leading-relaxed text-[var(--r-muted)]">
                {book.description}
              </p>
            )}
            <div className="mx-auto mt-8 max-w-xs rounded-xl border border-[var(--r-border)] bg-[var(--r-surface)] p-4 text-xs leading-relaxed text-[var(--r-muted)]">
              <BookOpen className="mx-auto mb-2 h-5 w-5 text-[var(--r-accent)]" />
              The first chapter is on its way. Check back soon!
            </div>
          </div>
        ) : (
          <article className="book-page-canvas min-h-[calc(100dvh-54px)] px-5 pb-14 pt-6 sm:px-10 sm:py-10 md:min-h-0 md:px-14 md:py-12">
            {/* Subtle Crimson Bookmark Ribbon Accent */}
            <div
              className="mx-auto mb-5 h-1 w-10 rounded-full bg-[var(--r-accent)]/80"
              aria-hidden="true"
            />

            {/* Book Frontispiece on the opening chapter */}
            {activeIndex === 0 && (
              <div className="mb-8 flex items-center gap-4 rounded-xl border border-[var(--r-border)] bg-[var(--r-surface)]/75 p-3.5 sm:p-4">
                <div className="w-14 shrink-0 pr-1 sm:w-16">
                  <div className="book-cover-3d relative aspect-[2/3] w-full overflow-hidden">
                    <Image
                      src={book.cover_image_url}
                      alt={book.title}
                      fill
                      priority
                      sizes="72px"
                      className="object-cover"
                    />
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--r-accent)]">
                    Now Reading
                  </p>
                  <p className="mt-0.5 font-[family-name:var(--font-display)] text-base font-bold leading-snug text-[var(--r-ink)] sm:text-lg">
                    {book.title}
                  </p>
                  {book.description && (
                    <p className="mt-1 line-clamp-2 font-serif text-xs leading-relaxed text-[var(--r-muted)]">
                      {book.description}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Verbatim Chapter Heading (zero automatic prefixes) */}
            <header className="mb-7 text-center">
              {activeIndex > 0 && (
                <p className="mb-1.5 text-[11px] uppercase tracking-[0.18em] text-[var(--r-muted)]">
                  {book.title}
                </p>
              )}
              <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold leading-tight text-[var(--r-ink)] sm:text-3xl">
                {currentChapter.heading}
              </h1>
              <div className="mx-auto mt-5 flex items-center justify-center gap-2.5 text-[var(--r-gold)]">
                <span className="h-px w-12 bg-[var(--r-border)]" />
                <span className="text-xs">&#10022;</span>
                <span className="h-px w-12 bg-[var(--r-border)]" />
              </div>
            </header>

            {/* Exact Story Content & Inline Pictures */}
            <div
              className="space-y-6"
              style={{
                fontSize: `${fontSize}px`,
                lineHeight: 1.85,
              }}
            >
              {currentChapter.blocks.map((block) =>
                block.type === "text" ? (
                  block.content.length > 0 ? (
                    <div key={block.id} className="story-verbatim">
                      {block.content}
                    </div>
                  ) : null
                ) : (
                  <figure
                    key={block.id}
                    className="my-7 overflow-hidden rounded-xl border border-[var(--r-border)] bg-[var(--r-surface)] p-2 shadow-xs"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxImage({
                          url: block.url,
                          caption: block.caption,
                        })
                      }
                      className="block w-full cursor-zoom-in focus:outline-none"
                      aria-label="View illustration fullscreen"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={block.url}
                        alt={block.caption || "Story illustration"}
                        loading="lazy"
                        className="mx-auto max-h-[540px] w-full rounded-lg object-contain"
                      />
                    </button>
                    {block.caption && (
                      <figcaption className="mt-2 px-2 pb-1 text-center font-serif text-xs italic text-[var(--r-muted)]">
                        {block.caption}
                      </figcaption>
                    )}
                  </figure>
                )
              )}
            </div>

            {/* End-of-Chapter Ornament */}
            <div className="my-10 flex items-center justify-center gap-3 text-[var(--r-gold)]">
              <span className="h-px w-14 bg-[var(--r-border)]" />
              <span className="text-xs tracking-[0.35em]">&#10022; &#10022; &#10022;</span>
              <span className="h-px w-14 bg-[var(--r-border)]" />
            </div>

            {/* Thumb-Friendly Page Turn Controls */}
            {chapters.length > 1 && (
              <nav
                aria-label="Chapter navigation"
                className="grid grid-cols-2 gap-3"
              >
                {prevChapter ? (
                  <button
                    type="button"
                    onClick={() => goToChapter(activeIndex - 1)}
                    className="flex flex-col items-start rounded-xl border border-[var(--r-border)] bg-[var(--r-surface)] px-3.5 py-3 text-left transition active:scale-[0.98]"
                  >
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--r-muted)]">
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Previous
                    </span>
                    <span className="mt-1 line-clamp-1 w-full font-[family-name:var(--font-display)] text-sm font-semibold text-[var(--r-ink)]">
                      {prevChapter.heading}
                    </span>
                  </button>
                ) : (
                  <div />
                )}

                {nextChapter ? (
                  <button
                    type="button"
                    onClick={() => goToChapter(activeIndex + 1)}
                    className="flex flex-col items-end rounded-xl bg-[var(--r-accent)] px-3.5 py-3 text-right text-[var(--r-accent-fg)] shadow-xs transition active:scale-[0.98]"
                  >
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider opacity-85">
                      Next
                      <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                    <span className="mt-1 line-clamp-1 w-full font-[family-name:var(--font-display)] text-sm font-semibold">
                      {nextChapter.heading}
                    </span>
                  </button>
                ) : (
                  <Link
                    href="/books"
                    className="flex flex-col items-end rounded-xl border border-[var(--r-border)] bg-[var(--r-surface)] px-3.5 py-3 text-right transition active:scale-[0.98]"
                  >
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--r-muted)]">
                      Finished
                    </span>
                    <span className="mt-1 font-[family-name:var(--font-display)] text-sm font-semibold text-[var(--r-ink)]">
                      Back to Shit Books
                    </span>
                  </Link>
                )}
              </nav>
            )}

            {/* Reader Feedback (keyed by chapterId so form resets cleanly when turning chapters) */}
            <FeedbackCard
              key={currentChapter.id}
              bookId={book.id}
              bookName={book.title}
              chapterId={currentChapter.id}
              chapterName={currentChapter.heading}
            />
          </article>
        )}
      </main>

      {/* One-Thumb Bottom Sheet: Chapters Drawer */}
      {drawer === "chapters" && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-[1px] sm:items-center sm:justify-center sm:p-4"
          onClick={() => setDrawer(null)}
        >
          <div
            className="max-h-[78dvh] w-full overflow-hidden rounded-t-2xl border border-[var(--r-border)] bg-[var(--r-page)] text-[var(--r-ink)] shadow-2xl sm:max-w-md sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--r-border)] px-5 py-4">
              <div className="min-w-0 pr-2">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--r-accent)]">
                  Table of Contents
                </p>
                <h2 className="truncate font-[family-name:var(--font-display)] text-base font-bold">
                  {book.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawer(null)}
                className="rounded-lg p-1.5 text-[var(--r-muted)] hover:bg-[var(--r-surface)]"
                aria-label="Close chapters"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="max-h-[60dvh] overflow-y-auto p-2.5">
              {chapters.map((chapter, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={chapter.id}
                    type="button"
                    onClick={() => goToChapter(idx)}
                    className={`mb-1 flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-left transition ${
                      isActive
                        ? "bg-[var(--r-accent)] text-[var(--r-accent-fg)]"
                        : "text-[var(--r-ink)] hover:bg-[var(--r-surface)]"
                    }`}
                  >
                    <span className="font-[family-name:var(--font-display)] text-sm font-medium leading-snug">
                      {chapter.heading}
                    </span>
                    {isActive && (
                      <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider opacity-85">
                        Reading
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* One-Thumb Bottom Sheet: Appearance Controls */}
      {drawer === "appearance" && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/45 backdrop-blur-[1px] sm:items-center sm:justify-center sm:p-4"
          onClick={() => setDrawer(null)}
        >
          <div
            className="w-full rounded-t-2xl border border-[var(--r-border)] bg-[var(--r-page)] p-5 text-[var(--r-ink)] shadow-2xl sm:max-w-sm sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-[family-name:var(--font-display)] text-base font-bold">
                Reading Appearance
              </h2>
              <button
                type="button"
                onClick={() => setDrawer(null)}
                className="rounded-lg p-1.5 text-[var(--r-muted)] hover:bg-[var(--r-surface)]"
                aria-label="Close appearance settings"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Theme Swatches */}
            <div className="mb-5">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--r-muted)]">
                Page Theme
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    {
                      id: "paper",
                      label: "Paper",
                      bg: "#fdfbf7",
                      fg: "#241e1c",
                    },
                    {
                      id: "sepia",
                      label: "Sepia",
                      bg: "#f6eedb",
                      fg: "#332920",
                    },
                    {
                      id: "night",
                      label: "Night",
                      bg: "#1b191f",
                      fg: "#e7e1d6",
                    },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTheme(item.id)}
                    style={{ backgroundColor: item.bg, color: item.fg }}
                    className={`rounded-xl border px-3 py-3 text-xs font-semibold transition ${
                      theme === item.id
                        ? "border-[var(--r-accent)] ring-2 ring-[var(--r-accent)]/35"
                        : "border-[var(--r-border)]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Font Size Control */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--r-muted)]">
                  Text Size
                </p>
                <span className="text-xs font-medium text-[var(--r-muted)]">
                  {fontSize}px
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={fontSize <= 14}
                  onClick={() => setFontSize((s) => Math.max(14, s - 1))}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--r-border)] bg-[var(--r-surface)] py-3 text-sm font-semibold text-[var(--r-ink)] active:scale-95 disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />A
                </button>
                <button
                  type="button"
                  disabled={fontSize >= 24}
                  onClick={() => setFontSize((s) => Math.min(24, s + 1))}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--r-border)] bg-[var(--r-surface)] py-3 text-base font-semibold text-[var(--r-ink)] active:scale-95 disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />A
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tap-to-Zoom Artwork Lightbox */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4 backdrop-blur-xs"
          onClick={() => setLightboxImage(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            className="absolute right-4 top-4 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25"
            aria-label="Close image preview"
          >
            <X className="h-5 w-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxImage.url}
            alt={lightboxImage.caption || "Story illustration"}
            className="max-h-[82dvh] max-w-full rounded-lg object-contain"
            onClick={(e) => e.stopPropagation()}
          />
          {lightboxImage.caption && (
            <p className="mt-3 max-w-lg text-center font-serif text-sm italic text-white/85">
              {lightboxImage.caption}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
