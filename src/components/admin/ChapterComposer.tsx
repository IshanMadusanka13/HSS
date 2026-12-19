"use client";

import { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Eye,
  ImagePlus,
  Loader2,
  PenLine,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { createChapterAction, updateChapterAction } from "@/actions/chapters";
import { compressImageForUpload } from "@/lib/image-compress";
import type { Book, Chapter, ChapterBlock } from "@/lib/types";

interface ChapterComposerProps {
  book: Book;
  chapter?: Chapter | null;
  onCancel: () => void;
  onSaved: (chapter: Chapter, isNew: boolean) => void;
}

function makeBlockId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function ChapterComposer({
  book,
  chapter,
  onCancel,
  onSaved,
}: ChapterComposerProps) {
  const isEditing = Boolean(chapter);
  const [heading, setHeading] = useState(chapter?.heading ?? "");
  const [blocks, setBlocks] = useState<ChapterBlock[]>(() => {
    if (chapter && chapter.blocks.length > 0) {
      return chapter.blocks;
    }
    return [{ id: makeBlockId("txt"), type: "text", content: "" }];
  });

  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const [saving, setSaving] = useState(false);
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Track last cursor position inside each text block for exact mid-story image insertion
  const cursorMapRef = useRef<Record<string, number>>({});
  const textareaRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});
  const pendingInsertRef = useRef<
    | { kind: "split"; blockId: string; cursorPos: number }
    | { kind: "append" }
    | { kind: "replace"; blockId: string }
    | null
  >(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function updateTextBlock(blockId: string, content: string) {
    setBlocks((prev) =>
      prev.map((b) =>
        b.id === blockId && b.type === "text" ? { ...b, content } : b
      )
    );
  }

  function updateImageCaption(blockId: string, caption: string) {
    setBlocks((prev) =>
      prev.map((b) =>
        b.id === blockId && b.type === "image" ? { ...b, caption } : b
      )
    );
  }

  function triggerInsertImageAtCursor(blockId: string) {
    const el = textareaRefs.current[blockId];
    const currentBlock = blocks.find((b) => b.id === blockId);
    const fallbackPos =
      currentBlock && currentBlock.type === "text"
        ? currentBlock.content.length
        : 0;
    const cursorPos =
      typeof el?.selectionStart === "number"
        ? el.selectionStart
        : (cursorMapRef.current[blockId] ?? fallbackPos);

    pendingInsertRef.current = { kind: "split", blockId, cursorPos };
    fileInputRef.current?.click();
  }

  function triggerAppendImage() {
    pendingInsertRef.current = { kind: "append" };
    fileInputRef.current?.click();
  }

  function triggerReplaceImage(blockId: string) {
    pendingInsertRef.current = { kind: "replace", blockId };
    fileInputRef.current?.click();
  }

  async function handleImagePicked(e: React.ChangeEvent<HTMLInputElement>) {
    const rawFile = e.target.files?.[0];
    const intent = pendingInsertRef.current;
    if (!rawFile || !intent) return;

    setError(null);
    const targetKey = intent.kind === "append" ? "append" : intent.blockId;
    setUploadingTarget(targetKey);

    try {
      const optimized = await compressImageForUpload(rawFile, {
        maxDimension: 1600,
        quality: 0.84,
      });

      const formData = new FormData();
      formData.append("file", optimized);
      formData.append("folder", "chapters");

      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        setError(data.error ?? "Failed to upload image.");
        return;
      }

      const imageUrl: string = data.url;

      if (intent.kind === "replace") {
        setBlocks((prev) =>
          prev.map((b) =>
            b.id === intent.blockId && b.type === "image"
              ? { ...b, url: imageUrl }
              : b
          )
        );
      } else if (intent.kind === "append") {
        setBlocks((prev) => [
          ...prev,
          { id: makeBlockId("img"), type: "image", url: imageUrl, caption: "" },
          { id: makeBlockId("txt"), type: "text", content: "" },
        ]);
      } else if (intent.kind === "split") {
        setBlocks((prev) => {
          const idx = prev.findIndex((b) => b.id === intent.blockId);
          if (idx === -1) return prev;
          const target = prev[idx];
          if (target.type !== "text") return prev;

          const pos = Math.max(0, Math.min(intent.cursorPos, target.content.length));
          const before = target.content.slice(0, pos);
          const after = target.content.slice(pos);

          const replacement: ChapterBlock[] = [];
          if (before.length > 0) {
            replacement.push({
              id: target.id,
              type: "text",
              content: before,
            });
          }

          replacement.push({
            id: makeBlockId("img"),
            type: "image",
            url: imageUrl,
            caption: "",
          });

          // Always provide a text block after the inserted image so typing can continue immediately
          replacement.push({
            id: before.length === 0 ? target.id : makeBlockId("txt"),
            type: "text",
            content: after,
          });

          const next = [...prev];
          next.splice(idx, 1, ...replacement);
          return next;
        });
      }
    } catch {
      setError("Network error while uploading story image.");
    } finally {
      setUploadingTarget(null);
      pendingInsertRef.current = null;
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function addTextBlockAtEnd() {
    setBlocks((prev) => [
      ...prev,
      { id: makeBlockId("txt"), type: "text", content: "" },
    ]);
  }

  function moveBlock(index: number, direction: -1 | 1) {
    setBlocks((prev) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(targetIndex, 0, moved);
      return copy;
    });
  }

  function removeBlock(index: number) {
    setBlocks((prev) => {
      if (prev.length === 1) {
        return [{ id: makeBlockId("txt"), type: "text", content: "" }];
      }

      const target = prev[index];
      const next = [...prev];
      next.splice(index, 1);

      // If removing an image leaves two text blocks right next to each other,
      // seamlessly stitch them back together preserving exact characters
      if (
        target.type === "image" &&
        index > 0 &&
        index < next.length &&
        next[index - 1].type === "text" &&
        next[index].type === "text"
      ) {
        const left = next[index - 1] as Extract<ChapterBlock, { type: "text" }>;
        const right = next[index] as Extract<ChapterBlock, { type: "text" }>;
        next.splice(index - 1, 2, {
          id: left.id,
          type: "text",
          content: left.content + right.content,
        });
      }

      return next;
    });
  }

  async function handleSave() {
    setError(null);

    if (!heading.trim()) {
      setError("Please enter a Chapter Heading.");
      return;
    }

    // Keep text blocks that have any content (including intentional whitespace) + all images
    const cleanedBlocks = blocks.filter((b) =>
      b.type === "image" ? Boolean(b.url) : b.content.length > 0
    );

    if (cleanedBlocks.length === 0) {
      setError("Please write the chapter content or add at least one image.");
      return;
    }

    setSaving(true);
    try {
      const result = isEditing && chapter
        ? await updateChapterAction({
            id: chapter.id,
            bookId: book.id,
            heading,
            blocks: cleanedBlocks,
          })
        : await createChapterAction({
            bookId: book.id,
            heading,
            blocks: cleanedBlocks,
          });

      if (!result.ok || !result.data) {
        setError(result.error ?? "Failed to save chapter.");
        return;
      }

      onSaved(result.data, !isEditing);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        onChange={handleImagePicked}
        className="hidden"
      />

      {/* Sticky Composer Action Bar */}
      <div className="sticky top-14 z-20 -mx-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-xl sm:border sm:bg-white">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setMode("edit")}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 transition ${
                mode === "edit"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <PenLine className="h-3.5 w-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => setMode("preview")}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 transition ${
                mode === "preview"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              Book Preview
            </button>
          </div>

          <button
            type="button"
            disabled={saving || Boolean(uploadingTarget)}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#8c2332] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#751d2a] disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {isEditing ? "Save" : "Publish"}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {mode === "edit" ? (
        <div className="space-y-4">
          {/* Chapter Heading Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
            <div className="mb-1 flex items-center justify-between gap-2">
              <label
                htmlFor="chapter-heading"
                className="text-sm font-semibold text-slate-800"
              >
                Chapter Heading <span className="text-red-500">*</span>
              </label>
              <span className="text-[11px] font-medium text-slate-400">
                Book: {book.title}
              </span>
            </div>
            <input
              id="chapter-heading"
              type="text"
              value={heading}
              onChange={(e) => setHeading(e.target.value)}
              placeholder="e.g. Chapter 01: The Quiet Storm (or Prologue)"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base font-medium text-slate-900 outline-none transition focus:border-[#8c2332] focus:ring-2 focus:ring-[#8c2332]/15"
            />
            <p className="mt-1.5 text-xs text-slate-500">
              Displayed <strong>exactly</strong> as typed — nothing like
              &ldquo;Chapter 01:&rdquo; is added automatically.
            </p>
          </div>

          {/* Exact-Position Story Blocks */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
            <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-800">
                  Story Content &amp; Inline Pictures
                </h3>
                <p className="text-xs text-slate-500">
                  Every line break, blank line, and space is preserved exactly. Place
                  your cursor anywhere in the text and tap{" "}
                  <strong>Insert Image at Cursor</strong> to place a picture at that
                  exact spot.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {blocks.map((block, index) => (
                <div
                  key={block.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {block.type === "text" ? "Story Text" : "Inline Picture"}
                    </span>

                    <div className="flex items-center gap-1">
                      {block.type === "text" && (
                        <button
                          type="button"
                          disabled={Boolean(uploadingTarget)}
                          onClick={() => triggerInsertImageAtCursor(block.id)}
                          className="mr-1 inline-flex items-center gap-1.5 rounded-lg border border-[#8c2332]/25 bg-[#8c2332]/8 px-2.5 py-1.5 text-xs font-semibold text-[#8c2332] transition hover:bg-[#8c2332]/15 disabled:opacity-50"
                        >
                          {uploadingTarget === block.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <ImagePlus className="h-3.5 w-3.5" />
                          )}
                          Insert Image at Cursor
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => moveBlock(index, -1)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-30"
                        aria-label="Move section up"
                        title="Move up"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={index === blocks.length - 1}
                        onClick={() => moveBlock(index, 1)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-30"
                        aria-label="Move section down"
                        title="Move down"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeBlock(index)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        aria-label="Remove section"
                        title="Remove"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {block.type === "text" ? (
                    <textarea
                      ref={(el) => {
                        textareaRefs.current[block.id] = el;
                      }}
                      rows={Math.max(6, Math.min(20, block.content.split("\n").length + 2))}
                      value={block.content}
                      onChange={(e) => {
                        cursorMapRef.current[block.id] = e.target.selectionStart;
                        updateTextBlock(block.id, e.target.value);
                      }}
                      onSelect={(e) => {
                        cursorMapRef.current[block.id] =
                          e.currentTarget.selectionStart;
                      }}
                      onKeyUp={(e) => {
                        cursorMapRef.current[block.id] =
                          e.currentTarget.selectionStart;
                      }}
                      onClick={(e) => {
                        cursorMapRef.current[block.id] =
                          e.currentTarget.selectionStart;
                      }}
                      placeholder="Write or paste your story text here... Exact line breaks and blank lines will be preserved."
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 font-serif text-base leading-relaxed text-slate-900 outline-none transition focus:border-[#8c2332] focus:ring-2 focus:ring-[#8c2332]/15"
                    />
                  ) : (
                    <div className="space-y-2.5">
                      <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-white">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={block.url}
                          alt={block.caption || "Chapter illustration"}
                          className="mx-auto max-h-80 w-full object-contain bg-slate-100"
                        />
                        {uploadingTarget === block.id && (
                          <div className="absolute inset-0 flex items-center justify-center bg-slate-900/45 text-white">
                            <Loader2 className="h-6 w-6 animate-spin" />
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <input
                          type="text"
                          value={block.caption ?? ""}
                          onChange={(e) =>
                            updateImageCaption(block.id, e.target.value)
                          }
                          placeholder="Optional picture caption..."
                          className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-slate-800 outline-none focus:border-[#8c2332] focus:ring-2 focus:ring-[#8c2332]/15 sm:text-sm"
                        />
                        <button
                          type="button"
                          disabled={Boolean(uploadingTarget)}
                          onClick={() => triggerReplaceImage(block.id)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <ImagePlus className="h-3.5 w-3.5" />
                          Replace Picture
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={addTextBlockAtEnd}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Text Section
              </button>
              <button
                type="button"
                disabled={Boolean(uploadingTarget)}
                onClick={triggerAppendImage}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                {uploadingTarget === "append" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ImagePlus className="h-3.5 w-3.5" />
                )}
                Add Picture at End
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Live Book Preview using exact reader styling */
        <div
          data-reader-theme="paper"
          className="rounded-2xl bg-[var(--r-desk)] p-2 sm:p-6"
        >
          <article className="book-page-canvas mx-auto max-w-2xl px-5 py-8 sm:px-10 sm:py-12">
            <p className="text-center text-xs uppercase tracking-[0.2em] text-[var(--r-muted)]">
              {book.title}
            </p>
            <h1 className="mt-2 text-center font-[family-name:var(--font-display)] text-2xl font-semibold text-[var(--r-ink)] sm:text-3xl">
              {heading || "Untitled Chapter"}
            </h1>
            <div className="mx-auto my-5 flex items-center justify-center gap-2 text-[var(--r-gold)]">
              <span className="h-px w-12 bg-[var(--r-border)]" />
              <span className="text-xs">&#10022;</span>
              <span className="h-px w-12 bg-[var(--r-border)]" />
            </div>

            <div className="space-y-6 text-[17px] leading-[1.85] text-[var(--r-ink)]">
              {blocks.map((block) =>
                block.type === "text" ? (
                  block.content.length > 0 ? (
                    <div key={block.id} className="story-verbatim">
                      {block.content}
                    </div>
                  ) : null
                ) : (
                  <figure
                    key={block.id}
                    className="my-6 overflow-hidden rounded-lg border border-[var(--r-border)] bg-[var(--r-surface)] p-2 shadow-xs"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={block.url}
                      alt={block.caption || "Story illustration"}
                      className="mx-auto max-h-[460px] w-full rounded object-contain"
                    />
                    {block.caption && (
                      <figcaption className="mt-2 px-2 pb-1 text-center font-serif text-xs italic text-[var(--r-muted)]">
                        {block.caption}
                      </figcaption>
                    )}
                  </figure>
                )
              )}
            </div>
          </article>
        </div>
      )}
    </div>
  );
}
