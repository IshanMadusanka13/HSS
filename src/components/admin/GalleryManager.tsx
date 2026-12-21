"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Images,
  Link2,
  Loader2,
  RefreshCw,
  Save,
  Search,
  Unlink,
} from "lucide-react";
import {
  disconnectGooglePhotosAction,
  saveAlbumVisibilityAction,
  syncGoogleAlbumsAction,
} from "@/actions/gallery";
import type { GalleryAlbum, GalleryConnectionStatus } from "@/lib/types";

interface GalleryManagerProps {
  initialAlbums: GalleryAlbum[];
  initialConnection: GalleryConnectionStatus;
  bannerNotice?: { type: "success" | "error"; text: string } | null;
  onToast: (msg: string) => void;
}

export function GalleryManager({
  initialAlbums,
  initialConnection,
  bannerNotice,
  onToast,
}: GalleryManagerProps) {
  const [albums, setAlbums] = useState<GalleryAlbum[]>(initialAlbums);
  const [connection, setConnection] =
    useState<GalleryConnectionStatus>(initialConnection);
  const [checkedIds, setCheckedIds] = useState<Set<string>>(
    () => new Set(initialAlbums.filter((a) => a.is_visible).map((a) => a.album_id))
  );
  const [search, setSearch] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [error, setError] = useState<string | null>(
    bannerNotice?.type === "error" ? bannerNotice.text : null
  );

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

  function selectAll() {
    setCheckedIds(new Set(albums.map((a) => a.album_id)));
  }

  function deselectAll() {
    setCheckedIds(new Set());
  }

  async function handleSync() {
    setError(null);
    setSyncing(true);
    try {
      const res = await syncGoogleAlbumsAction();
      if (!res.ok || !res.data) {
        setError(res.error ?? "Failed to sync albums from Google Photos.");
        return;
      }
      setAlbums(res.data);
      setCheckedIds(
        new Set(res.data.filter((a) => a.is_visible).map((a) => a.album_id))
      );
      setConnection((prev) => ({ ...prev, connected: true, error: undefined }));
      onToast(`Synced ${res.data.length} albums from Google Photos`);
    } finally {
      setSyncing(false);
    }
  }

  async function handleSaveVisibility() {
    setError(null);
    setSaving(true);
    try {
      const visibleList = Array.from(checkedIds);
      const res = await saveAlbumVisibilityAction(visibleList);
      if (!res.ok) {
        setError(res.error ?? "Could not save album selection.");
        return;
      }
      setAlbums((prev) =>
        prev.map((a) => ({ ...a, is_visible: checkedIds.has(a.album_id) }))
      );
      onToast(`Saved! ${visibleList.length} albums now visible in Shit Gallery`);
    } finally {
      setSaving(false);
    }
  }

  async function handleDisconnect() {
    const ok = window.confirm(
      "Disconnect Google Photos? You can reconnect anytime."
    );
    if (!ok) return;
    setDisconnecting(true);
    try {
      const res = await disconnectGooglePhotosAction();
      if (res.ok) {
        setConnection({ connected: false, email: "" });
        onToast("Disconnected Google Photos");
      }
    } finally {
      setDisconnecting(false);
    }
  }

  if (connection.needsSetup) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-xs">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <h2 className="text-base font-semibold text-amber-950">
              Run ChangeSet01.sql First
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-amber-900">
              To enable Shit Gallery and Google Photos album controls, run{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
                supabase/ChangeSet01.sql
              </code>{" "}
              in your Supabase Dashboard &rarr; SQL Editor, then refresh this page.
            </p>
            {connection.error && (
              <p className="mt-2.5 rounded-lg bg-white/80 p-2.5 font-mono text-xs text-red-700 break-words">
                {connection.error}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* OAuth redirect success notice */}
      {bannerNotice?.type === "success" && (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{bannerNotice.text}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Google Photos Connection Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                Google Photos Connection
              </h2>
              {connection.connected ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3 w-3" />
                  Connected
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                  <AlertTriangle className="h-3 w-3" />
                  {connection.error === "GOOGLE_TOKEN_EXPIRED"
                    ? "Session Expired"
                    : "Not Connected"}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {connection.connected
                ? `Connected account: ${connection.email}. Sync albums anytime to fetch new uploads.`
                : "Connect your Google Photos account once to load your albums. Tokens are saved securely in Supabase."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/api/google/auth"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#8c2332] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#751d2a]"
            >
              <Link2 className="h-3.5 w-3.5" />
              {connection.connected ? "Reconnect" : "Connect Google Photos"}
            </a>

            {connection.connected && (
              <>
                <button
                  type="button"
                  disabled={syncing}
                  onClick={handleSync}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  {syncing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  Sync Albums
                </button>
                <button
                  type="button"
                  disabled={disconnecting}
                  onClick={handleDisconnect}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                  title="Disconnect Google Photos"
                >
                  <Unlink className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Album Selection Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Albums for Shit Gallery
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Check the albums you want readers to see ({checkedIds.size} of{" "}
              {albums.length} selected).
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
              No Google Photos albums synced yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {connection.connected
                ? 'Tap "Sync Albums" above to load your Google Photos albums.'
                : 'Tap "Connect Google Photos" above to authorize access and load your albums.'}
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
                  onClick={selectAll}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-slate-700 hover:bg-slate-50"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={deselectAll}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-slate-700 hover:bg-slate-50"
                >
                  Deselect All
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {filteredAlbums.map((album) => {
                const isChecked = checkedIds.has(album.album_id);
                return (
                  <label
                    key={album.album_id}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${
                      isChecked
                        ? "border-[#8c2332]/40 bg-[#8c2332]/[0.04]"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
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
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {album.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {album.media_items_count}{" "}
                        {album.media_items_count === 1 ? "item" : "items"}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        isChecked
                          ? "bg-[#8c2332]/12 text-[#8c2332]"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {isChecked ? "Visible" : "Hidden"}
                    </span>
                  </label>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
