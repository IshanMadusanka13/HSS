"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  ChevronRight,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Images,
  Loader2,
  MessageSquareText,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import {
  deleteChapterAction,
  reorderChaptersAction,
} from "@/actions/chapters";
import { BookFormModal } from "@/components/admin/BookFormModal";
import { ChapterComposer } from "@/components/admin/ChapterComposer";
import { FeedbackInbox } from "@/components/admin/FeedbackInbox";
import { GalleryManager } from "@/components/admin/GalleryManager";
import type {
  Book,
  Chapter,
  Feedback,
  GalleryAlbum,
  GalleryConnectionStatus,
} from "@/lib/types";

interface AdminStudioClientProps {
  initialBooks: Book[];
  initialChaptersByBook: Record<string, Chapter[]>;
  initialFeedbacks: Feedback[];
  initialGalleryAlbums: GalleryAlbum[];
  initialGalleryConnection: GalleryConnectionStatus;
  initialTab?: "books" | "gallery" | "feedback";
  galleryBanner?: { type: "success" | "error"; text: string } | null;
}

export function AdminStudioClient({
  initialBooks,
  initialChaptersByBook,
  initialFeedbacks,
  initialGalleryAlbums,
  initialGalleryConnection,
  initialTab = "books",
  galleryBanner = null,
}: AdminStudioClientProps) {
  const [books, setBooks] = useState<Book[]>(initialBooks);
  const [chaptersByBook, setChaptersByBook] = useState<
    Record<string, Chapter[]>
  >(initialChaptersByBook);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>(initialFeedbacks);

  const [activeTab, setActiveTab] = useState<"books" | "gallery" | "feedback">(
    initialTab
  );
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [editingChapter, setEditingChapter] = useState<
    Chapter | "new" | null
  >(null);
  const [bookModal, setBookModal] = useState<Book | "new" | null>(null);
  const [busyChapterId, setBusyChapterId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const selectedBook = books.find((b) => b.id === selectedBookId) ?? null;
  const selectedChapters = selectedBook
    ? (chaptersByBook[selectedBook.id] ?? [])
    : [];

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  }

  function handleBookSaved(saved: Book, isNew: boolean) {
    if (isNew) {
      setBooks((prev) => [saved, ...prev]);
      setChaptersByBook((prev) => ({ ...prev, [saved.id]: [] }));
      setSelectedBookId(saved.id);
      showToast(`Created "${saved.title}"`);
    } else {
      setBooks((prev) =>
        prev.map((b) =>
          b.id === saved.id
            ? { ...saved, chapter_count: chaptersByBook[saved.id]?.length ?? 0 }
            : b
        )
      );
      showToast(`Updated "${saved.title}"`);
    }
    setBookModal(null);
  }

  function handleBookDeleted(bookId: string) {
    setBooks((prev) => prev.filter((b) => b.id !== bookId));
    setChaptersByBook((prev) => {
      const next = { ...prev };
      delete next[bookId];
      return next;
    });
    setFeedbacks((prev) => prev.filter((f) => f.book_id !== bookId));
    if (selectedBookId === bookId) {
      setSelectedBookId(null);
      setEditingChapter(null);
    }
    setBookModal(null);
    showToast("Book deleted");
  }

  function handleChapterSaved(saved: Chapter, isNew: boolean) {
    setChaptersByBook((prev) => {
      const current = prev[saved.book_id] ?? [];
      const nextList = isNew
        ? [...current, saved]
        : current.map((c) => (c.id === saved.id ? saved : c));
      return { ...prev, [saved.book_id]: nextList };
    });

    if (isNew) {
      setBooks((prev) =>
        prev.map((b) =>
          b.id === saved.book_id
            ? { ...b, chapter_count: (b.chapter_count ?? 0) + 1 }
            : b
        )
      );
      showToast("Chapter published");
    } else {
      showToast("Chapter saved");
    }

    setEditingChapter(null);
  }

  async function handleDeleteChapter(chapter: Chapter) {
    const confirmed = window.confirm(
      `Delete "${chapter.heading}"? This cannot be undone.`
    );
    if (!confirmed) return;

    setBusyChapterId(chapter.id);
    try {
      const res = await deleteChapterAction(chapter.id, chapter.book_id);
      if (res.ok) {
        setChaptersByBook((prev) => ({
          ...prev,
          [chapter.book_id]: (prev[chapter.book_id] ?? []).filter(
            (c) => c.id !== chapter.id
          ),
        }));
        setBooks((prev) =>
          prev.map((b) =>
            b.id === chapter.book_id
              ? { ...b, chapter_count: Math.max(0, (b.chapter_count ?? 1) - 1) }
              : b
          )
        );
        setFeedbacks((prev) =>
          prev.filter((f) => f.chapter_id !== chapter.id)
        );
        showToast("Chapter deleted");
      }
    } finally {
      setBusyChapterId(null);
    }
  }

  async function handleReorderChapter(index: number, direction: -1 | 1) {
    if (!selectedBook) return;
    const target = index + direction;
    if (target < 0 || target >= selectedChapters.length) return;

    const reordered = [...selectedChapters];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);

    setChaptersByBook((prev) => ({
      ...prev,
      [selectedBook.id]: reordered.map((c, idx) => ({ ...c, sort_order: idx })),
    }));

    setReordering(true);
    try {
      await reorderChaptersAction(
        selectedBook.id,
        reordered.map((c) => c.id)
      );
    } finally {
      setReordering(false);
    }
  }

  return (
    <div className="min-h-dvh pb-16">
      {/* Studio Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-2 px-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.jpg"
              alt="Holy Shit Squad"
              className="h-8 w-8 shrink-0 rounded-lg border border-slate-200 object-cover"
            />
            <span className="hidden truncate font-[family-name:var(--font-display)] text-base font-bold text-slate-900 sm:inline">
              Holy Shit Squad{" "}
              <span className="font-sans text-xs font-medium text-[#8c2332]">
                Studio
              </span>
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("books");
                  setEditingChapter(null);
                }}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition ${
                  activeTab === "books"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                Books
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("gallery");
                  setEditingChapter(null);
                }}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition ${
                  activeTab === "gallery"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Images className="h-3.5 w-3.5" />
                Gallery
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("feedback");
                  setEditingChapter(null);
                }}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition ${
                  activeTab === "feedback"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <MessageSquareText className="h-3.5 w-3.5" />
                <span className="hidden xs:inline sm:inline">Feedback</span>
                {feedbacks.length > 0 && (
                  <span className="rounded-full bg-[#8c2332] px-1.5 text-[10px] text-white">
                    {feedbacks.length}
                  </span>
                )}
              </button>
            </div>

            <Link
              href="/"
              target="_blank"
              className="hidden items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 md:inline-flex"
            >
              View Site
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-4xl px-4 py-5">
        {activeTab === "gallery" ? (
          <GalleryManager
            initialAlbums={initialGalleryAlbums}
            initialConnection={initialGalleryConnection}
            bannerNotice={galleryBanner}
            onToast={showToast}
          />
        ) : activeTab === "feedback" ? (
          <FeedbackInbox
            books={books}
            feedbacks={feedbacks}
            onDeleted={(id) => {
              setFeedbacks((prev) => prev.filter((f) => f.id !== id));
              showToast("Feedback deleted");
            }}
          />
        ) : editingChapter && selectedBook ? (
          <ChapterComposer
            book={selectedBook}
            chapter={editingChapter === "new" ? null : editingChapter}
            onCancel={() => setEditingChapter(null)}
            onSaved={handleChapterSaved}
          />
        ) : selectedBook ? (
          /* Selected Book -> Chapter Management View */
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setSelectedBookId(null)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="h-4 w-4" />
              All Books
            </button>

            <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3.5">
                <div className="h-20 w-14 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-100 shadow-xs">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={selectedBook.cover_image_url}
                    alt={selectedBook.title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <h1 className="truncate font-[family-name:var(--font-display)] text-lg font-bold text-slate-900">
                    {selectedBook.title}
                  </h1>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {selectedChapters.length}{" "}
                    {selectedChapters.length === 1 ? "chapter" : "chapters"}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setBookModal(selectedBook)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil className="h-3 w-3" />
                      Edit Book
                    </button>
                    <Link
                      href={`/book/${selectedBook.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Read Live
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setEditingChapter("new")}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#8c2332] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#751d2a] sm:w-auto"
              >
                <Plus className="h-4 w-4" />
                Add Chapter
              </button>
            </div>

            {selectedChapters.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
                <FileText className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-3 text-sm font-medium text-slate-700">
                  No chapters in this book yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Add your first chapter with exact text formatting and inline
                  pictures.
                </p>
                <button
                  type="button"
                  onClick={() => setEditingChapter("new")}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#8c2332] px-4 py-2 text-sm font-semibold text-white hover:bg-[#751d2a]"
                >
                  <Plus className="h-4 w-4" />
                  Write First Chapter
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {selectedChapters.map((chapter, index) => {
                  const imageCount = chapter.blocks.filter(
                    (b) => b.type === "image"
                  ).length;

                  return (
                    <div
                      key={chapter.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {chapter.heading}
                        </p>
                        <div className="mt-1 flex items-center gap-3 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <ImageIcon className="h-3.5 w-3.5" />
                            {imageCount}{" "}
                            {imageCount === 1 ? "picture" : "pictures"}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          disabled={index === 0 || reordering}
                          onClick={() => handleReorderChapter(index, -1)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                          aria-label="Move chapter up"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={
                            index === selectedChapters.length - 1 || reordering
                          }
                          onClick={() => handleReorderChapter(index, 1)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                          aria-label="Move chapter down"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingChapter(chapter)}
                          className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={busyChapterId === chapter.id}
                          onClick={() => handleDeleteChapter(chapter)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                          aria-label="Delete chapter"
                        >
                          {busyChapterId === chapter.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* Books Overview */
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h1 className="text-lg font-bold text-slate-900">
                  Shit Books ({books.length})
                </h1>
                <p className="text-xs text-slate-500">
                  Tap any book to add or edit chapters.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBookModal("new")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#8c2332] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#751d2a]"
              >
                <Plus className="h-4 w-4" />
                New Book
              </button>
            </div>

            {books.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
                <BookOpen className="mx-auto h-9 w-9 text-slate-300" />
                <p className="mt-3 text-sm font-semibold text-slate-700">
                  No books yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Create your first story book to display it in Shit Books.
                </p>
                <button
                  type="button"
                  onClick={() => setBookModal("new")}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#8c2332] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#751d2a]"
                >
                  <Plus className="h-4 w-4" />
                  Create First Book
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {books.map((book) => {
                  const count = chaptersByBook[book.id]?.length ?? 0;
                  return (
                    <div
                      key={book.id}
                      className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs transition hover:border-slate-300"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedBookId(book.id)}
                        className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
                      >
                        <div className="h-20 w-14 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-100 shadow-xs">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={book.cover_image_url}
                            alt={book.title}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h2 className="truncate font-[family-name:var(--font-display)] text-base font-bold text-slate-900">
                            {book.title}
                          </h2>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {count} {count === 1 ? "chapter" : "chapters"}
                          </p>
                          <span className="mt-2 inline-flex items-center gap-0.5 text-xs font-semibold text-[#8c2332]">
                            Manage Chapters
                            <ChevronRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setBookModal(book)}
                        className="shrink-0 rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                        aria-label={`Edit ${book.title}`}
                        title="Edit book details"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {bookModal && (
        <BookFormModal
          book={bookModal === "new" ? null : bookModal}
          onClose={() => setBookModal(null)}
          onSaved={handleBookSaved}
          onDeleted={handleBookDeleted}
        />
      )}

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
