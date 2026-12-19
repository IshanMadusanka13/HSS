"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, MessageSquareHeart, Send } from "lucide-react";
import { submitFeedbackAction } from "@/actions/feedback";

interface FeedbackCardProps {
  bookId: string;
  bookName: string;
  chapterId: string;
  chapterName: string;
}

export function FeedbackCard({
  bookId,
  bookName,
  chapterId,
  chapterName,
}: FeedbackCardProps) {
  const [username, setUsername] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!username.trim()) {
      setError("Please enter your name.");
      return;
    }
    if (!message.trim()) {
      setError("Please write your feedback before sending.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitFeedbackAction({
        bookId,
        chapterId,
        username,
        message,
      });

      if (!result.ok) {
        setError(result.error ?? "Could not send feedback. Please try again.");
        return;
      }

      setSubmitted(true);
      setMessage("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-label="Reader Feedback"
      className="mt-10 rounded-2xl border border-[var(--r-border)] bg-[var(--r-surface)] p-5 shadow-xs sm:p-6"
    >
      <div className="flex items-center gap-2">
        <MessageSquareHeart className="h-5 w-5 text-[var(--r-accent)]" />
        <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold text-[var(--r-ink)]">
          Reader&rsquo;s Note &amp; Feedback
        </h2>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-[var(--r-muted)]">
        Share your thoughts on this chapter. Book and chapter details are attached
        automatically.
      </p>

      {/* Auto-captured metadata badges */}
      <div className="mt-3.5 flex flex-wrap gap-2 text-xs">
        <span className="inline-flex max-w-full items-center gap-1 rounded-full border border-[var(--r-border)] bg-[var(--r-page)] px-3 py-1 text-[var(--r-muted)]">
          <strong className="font-semibold text-[var(--r-ink)]">Book:</strong>
          <span className="truncate">{bookName}</span>
        </span>
        <span className="inline-flex max-w-full items-center gap-1 rounded-full border border-[var(--r-border)] bg-[var(--r-page)] px-3 py-1 text-[var(--r-muted)]">
          <strong className="font-semibold text-[var(--r-ink)]">Chapter:</strong>
          <span className="truncate">{chapterName}</span>
        </span>
      </div>

      {submitted ? (
        <div className="mt-5 rounded-xl border border-[var(--r-border)] bg-[var(--r-page)] p-5 text-center">
          <CheckCircle2 className="mx-auto h-7 w-7 text-[var(--r-accent)]" />
          <p className="mt-2 font-[family-name:var(--font-display)] text-base font-semibold text-[var(--r-ink)]">
            Thank you for your feedback!
          </p>
          <p className="mt-1 text-xs text-[var(--r-muted)]">
            Your note for &ldquo;{chapterName}&rdquo; has been saved.
          </p>
          <button
            type="button"
            onClick={() => setSubmitted(false)}
            className="mt-4 rounded-xl border border-[var(--r-border)] px-4 py-2 text-xs font-semibold text-[var(--r-ink)] transition hover:opacity-80"
          >
            Write another note
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {error && (
            <div className="rounded-xl border border-red-400/40 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="feedback-username"
              className="mb-1 block text-xs font-semibold text-[var(--r-ink)]"
            >
              Your Name
            </label>
            <input
              id="feedback-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username..."
              maxLength={80}
              required
              className="w-full rounded-xl border border-[var(--r-border)] bg-[var(--r-page)] px-3.5 py-2.5 text-base text-[var(--r-ink)] placeholder:text-[var(--r-muted)]/70 outline-none transition focus:border-[var(--r-accent)]"
            />
          </div>

          <div>
            <label
              htmlFor="feedback-message"
              className="mb-1 block text-xs font-semibold text-[var(--r-ink)]"
            >
              Feedback
            </label>
            <textarea
              id="feedback-message"
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="What did you think of this chapter?"
              maxLength={3000}
              required
              className="w-full rounded-xl border border-[var(--r-border)] bg-[var(--r-page)] px-3.5 py-2.5 text-base leading-relaxed text-[var(--r-ink)] placeholder:text-[var(--r-muted)]/70 outline-none transition focus:border-[var(--r-accent)]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--r-accent)] px-5 py-3 text-sm font-semibold text-[var(--r-accent-fg)] shadow-xs transition active:scale-[0.99] disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Send Feedback
          </button>
        </form>
      )}
    </section>
  );
}
