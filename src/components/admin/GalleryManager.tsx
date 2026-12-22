"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Images,
  Link2,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import {
  addSharedAlbumAction,
  deleteSharedAlbumAction,
  refreshSharedAlbumAction,
  reorderGalleryAlbumsAction,
  saveAlbumVisibilityAction,
} from "@/actions/gallery";
import type { GalleryAlbum } from "@/lib/types";

interface GalleryManagerProps {
  initialAlbums: GalleryAlbum[];
  needsSetup?: boolean;
  setupError?: string;
  onToast: (msg: string) => void;
}

export function GalleryManager({
  initialAlbums,
  needsSetup = false,
  setupError,
  onToast,
}: GalleryManagerProps) {
  const [albums, setAlbums] = useState<GalleryAlbum[]>(initialAlbums);
  const [checkedIds, setCheckedIds] = useState<Set<string>>(
    () =>
      new Set(initialAlbums.filter((a) => a.is_visible).map((a) => a.album_id))
  );

  const [shareUrl, setShareUrl] = useState("");
  const [customTitle, setCustomTitle] = useState("");
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [refreshingId, setRefreshingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  const hasUnsavedChanges = useMemo(() => {
    for (const album of albums) {
      const checked = checkedIds.has(album.album_id);
      if (checked !== album.is_visible) return true;
    }
    return false;
  }, [albums, checkedIds]);

  const filteredAlbums = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return albums;
    return albums.filter((a) => a.title.toLowerCase().includes(q));
  }, [albums, search]);

  function toggleAlbum(albumId: string) {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(albumId)) {
        next.delete(albumId);
      } else {
        next.add(albumId);
      }
      return next;
    });
  }

  async function handleAddAlbum(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!shareUrl.trim()) {
      setError("Please paste a Google Photos shared album link.");
      return;
    }

    setAdding(true);
    try {
      const res = await addSharedAlbumAction({
        shareUrl,
        customTitle: customTitle.trim() || undefined,
      });

      if (!res.ok || !res.data) {
        setError(res.error ?? "Could not add album.");
        return;
      }

      const added = res.data;
      setAlbums((prev) => {
        const exists = prev.some((a) => a.album_id === added.album_id);
        return exists
          ? prev.map((a) => (a.album_id === added.album_id ? added : a))
          : [...prev, added];
      });
      setCheckedIds((prev) => {
        const next = new Set(prev);
        if (added.is_visible) next.add(added.album_id);
        return next;
      });
      setShareUrl("");
      setCustomTitle("");
      onToast(`Added "${added.title}" (${added.media_items_count} items)`);
    } finally {
      setAdding(false);
    }
  }

  async function handleRefresh(albumId: string) {
    setError(null);
    setRefreshingId(albumId);
    try {
      const res = await refreshSharedAlbumAction(albumId);
      if (!res.ok || !res.data) {
        setError(res.error ?? "Could not refresh album.");
        return;
      }
      const updated = res.data;
      setAlbums((prev) =>
        prev.map((a) => (a.album_id === updated.album_id ? updated : a))
      );
      onToast(`Refreshed "${updated.title}"`);
    } finally {
      setRefreshingId(null);
    }
  }

  async function handleDelete(album: GalleryAlbum) {
    const ok = window.confirm(
      `Remove "${album.title}" from Shit Gallery? (Your Google Photos album is untouched.)`
    );
    if (!ok) return;

    setDeletingId(album.album_id);
    setError(null);
    try {
      const res = await deleteSharedAlbumAction(album.album_id);
      if (!res.ok) {
        setError(res.error ?? "Could not remove album.");
        return;
      }
      setAlbums((prev) => prev.filter((a) => a.album_id !== album.album_id));
      setCheckedIds((prev) => {
        const next = new Set(prev);
        next.delete(album.album_id);
        return next;
      });
      onToast("Album removed");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleReorder(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= albums.length) return;
    const copy = [...albums];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    setAlbums(copy.map((a, idx) => ({ ...a, sort_order: idx })));

    setReordering(true);
    try {
      await reorderGalleryAlbumsAction(copy.map((a) => a.album_id));
    } finally {
      setReordering(false);
    }
  }

  async function handleSaveVisibility() {
    setError(null);
    setSaving(true);
    try {
      const visibleList = Array.from(checkedIds);
      const res = await saveAlbumVisibilityAction(visibleList);
      if (!res.ok) {
        setError(res.error ?? "Could not save album visibility.");
        return;
      }
      setAlbums((prev) =>
        prev.map((a) => ({ ...a, is_visible: checkedIds.has(a.album_id) }))
      );
      onToast(`Saved! ${visibleList.length} albums visible in Shit Gallery`);
    } finally {
      setSaving(false);
    }
  }

  if (needsSetup) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-xs">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <h2 className="text-base font-semibold text-amber-950">
              Run ChangeSet02.sql First
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-amber-900">
              Run{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
                supabase/ChangeSet02.sql
              </code>{" "}
              in your Supabase Dashboard &rarr; SQL Editor, then refresh this page.
            </p>
            {setupError && (
              <p className="mt-2.5 rounded-lg bg-white/80 p-2.5 font-mono text-xs text-red-700 break-words">
                {setupError}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Add Google Photos Shared Album Card */}
      <form
        onSubmit={handleAddAlbum}
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
      >
        <div className="flex items-center gap-2">
          <Link2 className="h-4 w-4 text-[#8c2332]" />
          <h2 className="text-base font-semibold text-slate-900">
            Add Google Photos Album
          </h2>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          In Google Photos, open any album &rarr; tap <strong>Share</strong>{" "}
          &rarr; <strong>Create link</strong> and paste it below. Album title,
          cover, and photos are loaded automatically without re-uploading.
        </p>

        <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          <input
            type="url"
            value={shareUrl}
            onChange={(e) => setShareUrl(e.target.value)}
            placeholder="https://photos.app.goo.gl/..."
            required
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-[#8c2332] focus:ring-2 focus:ring-[#8c2332]/15 sm:col-span-6 sm:text-sm"
          />
          <input
            type="text"
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            placeholder="Custom name (optional — auto-detected)"
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-[#8c2332] focus:ring-2 focus:ring-[#8c2332]/15 sm:col-span-4 sm:text-sm"
          />
          <button
            type="submit"
            disabled={adding}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#8c2332] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#751d2a] disabled:opacity-60 sm:col-span-2"
          >
            {adding ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            Add
          </button>
        </div>
      </form>

      {/* Album Visibility Checklist Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Shit Gallery Albums ({checkedIds.size} of {albums.length} visible)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Check the albums you want displayed to users, then click Save
              Selection.
            </p>
          </div>

          <button
            type="button"
            disabled={saving || albums.length === 0}
            onClick={handleSaveVisibility}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition disabled:opacity-50 ${
              hasUnsavedChanges
                ? "bg-[#8c2332] hover:bg-[#751d2a]"
                : "bg-slate-800 hover:bg-slate-900"
            }`}
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {hasUnsavedChanges ? "Save Selection *" : "Save Selection"}
          </button>
        </div>

        {albums.length === 0 ? (
          <div className="py-12 text-center">
            <Images className="mx-auto h-9 w-9 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-700">
              No albums added yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Paste your first Google Photos shared album link above to add it.
            </p>
          </div>
        ) : (
          <>
            <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter albums by name..."
                  className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-base text-slate-900 outline-none focus:border-[#8c2332] sm:text-sm"
                />
              </div>

              <div className="flex items-center gap-2 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() =>
                    setCheckedIds(new Set(albums.map((a) => a.album_id)))
                  }
                  className="rounded-lg border border-slate-200 px-3 py-2 text-slate-700 hover:bg-slate-50"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() => setCheckedIds(new Set())}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-slate-700 hover:bg-slate-50"
                >
                  Deselect All
                </button>
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
              {filteredAlbums.map((album, idx) => {
                const isChecked = checkedIds.has(album.album_id);
                const actualIndex = albums.findIndex(
                  (a) => a.album_id === album.album_id
                );

                return (
                  <div
                    key={album.album_id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 transition ${
                      isChecked
                        ? "border-[#8c2332]/40 bg-[#8c2332]/[0.04]"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleAlbum(album.album_id)}
                        className="h-5 w-5 shrink-0 cursor-pointer rounded border-slate-300 accent-[#8c2332]"
                      />

                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                        {album.cover_photo_base_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={`${album.cover_photo_base_url}=w160-h160-c`}
                            alt={album.title}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-slate-400">
                            <Images className="h-5 w-5" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {album.title}
                          </p>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              isChecked
                                ? "bg-[#8c2332]/12 text-[#8c2332]"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {isChecked ? "Visible" : "Hidden"}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {album.media_items_count}{" "}
                          {album.media_items_count === 1 ? "item" : "items"}
                        </p>
                      </div>
                    </label>

                    <div className="flex shrink-0 items-center gap-1">
                      {!search && (
                        <>
                          <button
                            type="button"
                            disabled={idx === 0 || reordering}
                            onClick={() => handleReorder(actualIndex, -1)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                            title="Move up"
                            aria-label="Move album up"
                          >
                            <ArrowUp className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === albums.length - 1 || reordering}
                            onClick={() => handleReorder(actualIndex, 1)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                            title="Move down"
                            aria-label="Move album down"
                          >
                            <ArrowDown className="h-4 w-4" />
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        disabled={refreshingId === album.album_id}
                        onClick={() => handleRefresh(album.album_id)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
                        title="Refresh cover & item count from Google Photos"
                        aria-label="Refresh album"
                      >
                        {refreshingId === album.album_id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <RefreshCw className="h-4 w-4" />
                        )}
                      </button>

                      <a
                        href={album.share_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        title="Open in Google Photos"
                        aria-label="Open in Google Photos"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>

                      <button
                        type="button"
                        disabled={deletingId === album.album_id}
                        onClick={() => handleDelete(album)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                        title="Remove album"
                        aria-label="Remove album"
                      >
                        {deletingId === album.album_id ? (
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
          </>
        )}
      </div>
    </div>
  );
}
