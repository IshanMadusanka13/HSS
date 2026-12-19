"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2, X } from "lucide-react";
import {
  createBookAction,
  deleteBookAction,
  updateBookAction,
} from "@/actions/books";
import { compressImageForUpload } from "@/lib/image-compress";
import type { Book } from "@/lib/types";

interface BookFormModalProps {
  book?: Book | null;
  onClose: () => void;
  onSaved: (book: Book, isNew: boolean) => void;
  onDeleted?: (bookId: string) => void;
}

export function BookFormModal({
  book,
  onClose,
  onSaved,
  onDeleted,
}: BookFormModalProps) {
  const isEditing = Boolean(book);
  const [title, setTitle] = useState(book?.title ?? "");
  const [description, setDescription] = useState(book?.description ?? "");
  const [coverImageUrl, setCoverImageUrl] = useState(book?.cover_image_url ?? "");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;

    setError(null);
    setUploading(true);
    try {
      const optimized = await compressImageForUpload(rawFile, {
        maxDimension: 1400,
        quality: 0.85,
      });

      const formData = new FormData();
      formData.append("file", optimized);
      formData.append("folder", "covers");

      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        setError(data.error ?? "Failed to upload cover image.");
        return;
      }

      setCoverImageUrl(data.url);
    } catch {
      setError("Network error while uploading cover image.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("Please enter a Book Name.");
      return;
    }
    if (!coverImageUrl) {
      setError("Please upload a Cover Page Picture.");
      return;
    }

    setSaving(true);
    try {
      const result = isEditing && book
        ? await updateBookAction({
            id: book.id,
            title,
            coverImageUrl,
            description,
          })
        : await createBookAction({
            title,
            coverImageUrl,
            description,
          });

      if (!result.ok || !result.data) {
        setError(result.error ?? "Could not save book.");
        return;
      }

      onSaved(result.data, !isEditing);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!book) return;
    setDeleting(true);
    setError(null);
    try {
      const result = await deleteBookAction(book.id);
      if (!result.ok) {
        setError(result.error ?? "Failed to delete book.");
        return;
      }
      onDeleted?.(book.id);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-[2px] sm:items-center sm:p-4">
      <div className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white shadow-2xl sm:max-w-lg sm:rounded-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            {isEditing ? "Edit Book" : "Create New Book"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="book-title"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Book Name <span className="text-red-500">*</span>
            </label>
            <input
              id="book-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter book name..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none transition focus:border-[#8c2332] focus:ring-2 focus:ring-[#8c2332]/15"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Cover Page Picture <span className="text-red-500">*</span>
            </label>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              onChange={handleCoverUpload}
              className="hidden"
            />

            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
              <div className="relative mx-auto aspect-[2/3] w-36 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 shadow-sm sm:mx-0">
                {coverImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={coverImageUrl}
                    alt="Book cover preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center p-3 text-center text-xs text-slate-400">
                    <ImagePlus className="mb-1.5 h-6 w-6" />
                    2:3 Cover Preview
                  </div>
                )}
                {uploading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-900/45 text-white">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                )}
              </div>

              <div className="flex flex-1 flex-col gap-2">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 active:scale-[0.99] disabled:opacity-60"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Uploading cover...
                    </>
                  ) : (
                    <>
                      <ImagePlus className="h-4 w-4" />
                      {coverImageUrl ? "Change Cover Picture" : "Upload Cover Picture"}
                    </>
                  )}
                </button>
                <p className="text-xs leading-relaxed text-slate-500">
                  Portrait book cover (2:3 ratio) looks best. Images are automatically
                  optimized to WebP before saving to Supabase Storage.
                </p>
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="book-desc"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Short Blurb <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              id="book-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="A brief synopsis shown inside the book..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none transition focus:border-[#8c2332] focus:ring-2 focus:ring-[#8c2332]/15"
            />
          </div>

          <div className="flex flex-col-reverse gap-2.5 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
            {isEditing ? (
              confirmDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={handleDelete}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
                  >
                    {deleting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                    Confirm Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-xl px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 px-3.5 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete Book
                </button>
              )
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 sm:flex-none"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploading}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#8c2332] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#751d2a] disabled:opacity-60 sm:flex-none"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {isEditing ? "Save Changes" : "Create Book"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
