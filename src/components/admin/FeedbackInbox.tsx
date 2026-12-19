"use client";

import { useMemo, useState } from "react";
import { Loader2, MessageSquareText, Trash2 } from "lucide-react";
import { deleteFeedbackAction } from "@/actions/feedback";
import type { Book, Feedback } from "@/lib/types";

interface FeedbackInboxProps {
  books: Book[];
  feedbacks: Feedback[];
  onDeleted: (feedbackId: string) => void;
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function FeedbackInbox({
  books,
  feedbacks,
  onDeleted,
}: FeedbackInboxProps) {
  const [selectedBookId, setSelectedBookId] = useState<string>("all");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (selectedBookId === "all") return feedbacks;
    return feedbacks.filter((f) => f.book_id === selectedBookId);
  }, [feedbacks, selectedBookId]);

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      const res = await deleteFeedbackAction(id);
      if (res.ok) {
        onDeleted(id);
      }
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Reader Feedback ({filtered.length})
          </h2>
          <p className="text-xs text-slate-500">
            Book name and chapter heading are automatically attached to each note.
          </p>
        </div>

        <select
          value={selectedBookId}
          onChange={(e) => setSelectedBookId(e.target.value)}
          aria-label="Filter feedback by book"
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-slate-800 outline-none focus:border-[#8c2332] sm:text-sm"
        >
          <option value="all">All Books ({feedbacks.length})</option>
          {books.map((book) => (
            <option key={book.id} value={book.id}>
              {book.title}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <MessageSquareText className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-3 text-sm font-medium text-slate-600">
            No reader feedback yet.
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Notes submitted by readers on any chapter will show up right here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {item.username}
                    </span>
                    <span className="text-xs text-slate-400">
                      {formatDate(item.created_at)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <span className="inline-flex items-center rounded-full bg-[#8c2332]/10 px-2.5 py-0.5 text-xs font-medium text-[#8c2332]">
                      {item.book_name}
                    </span>
                    <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                      {item.chapter_name}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={deletingId === item.id}
                  onClick={() => handleDelete(item.id)}
                  className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                  aria-label="Delete feedback"
                  title="Delete feedback"
                >
                  {deletingId === item.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                </button>
              </div>

              <p className="mt-3 whitespace-pre-wrap break-words rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm leading-relaxed text-slate-700">
                {item.message}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
