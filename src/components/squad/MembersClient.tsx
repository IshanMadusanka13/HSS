"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  Check,
  Loader2,
  Lock,
  LogOut,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import {
  resetMemberAvatarAction,
  updateMemberAvatarAction,
} from "@/actions/squad";
import { SiteNav } from "@/components/layout/SiteNav";
import { useSquadAuth } from "@/components/squad/SquadAuthProvider";
import { compressImageForUpload } from "@/lib/image-compress";
import type { SquadMember } from "@/lib/types";

interface MembersClientProps {
  initialMembers: SquadMember[];
  needsSetup: boolean;
}

export function MembersClient({
  initialMembers,
  needsSetup,
}: MembersClientProps) {
  const { activeMemberId, logout, updateMemberLocal } = useSquadAuth();
  const [members, setMembers] = useState<SquadMember[]>(initialMembers);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingMemberRef = useRef<SquadMember | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }

  function triggerFilePicker(member: SquadMember) {
    setError(null);
    pendingMemberRef.current = member;
    fileInputRef.current?.click();
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const rawFile = e.target.files?.[0];
    e.target.value = "";
    const target = pendingMemberRef.current;
    if (!rawFile || !target) return;

    if (target.id !== activeMemberId) {
      setError("You can only change your own profile picture.");
      return;
    }

    setError(null);
    setUploadingId(target.id);

    try {
      const file = await compressImageForUpload(rawFile, {
        maxDimension: 1000,
        quality: 0.86,
      });

      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "avatars");

      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const uploadJson = (await uploadRes.json()) as {
        ok?: boolean;
        url?: string;
        error?: string;
      };

      if (!uploadRes.ok || !uploadJson.ok || !uploadJson.url) {
        setError(uploadJson.error ?? "Could not upload image.");
        return;
      }

      const saveRes = await updateMemberAvatarAction({
        memberId: target.id,
        avatarUrl: uploadJson.url,
      });

      if (!saveRes.ok || !saveRes.data) {
        setError(saveRes.error ?? "Could not save profile picture.");
        return;
      }

      const updated = saveRes.data;
      setMembers((prev) =>
        prev.map((m) => (m.id === updated.id ? updated : m))
      );
      updateMemberLocal(updated);
      showToast(`${updated.name}'s profile pic updated!`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update profile picture."
      );
    } finally {
      setUploadingId(null);
      pendingMemberRef.current = null;
    }
  }

  async function handleResetAvatar(member: SquadMember) {
    if (member.id !== activeMemberId) return;
    setError(null);
    setResettingId(member.id);

    try {
      const res = await resetMemberAvatarAction(member.id);
      if (!res.ok || !res.data) {
        setError(res.error ?? "Could not reset profile picture.");
        return;
      }
      const updated = res.data;
      setMembers((prev) =>
        prev.map((m) => (m.id === updated.id ? updated : m))
      );
      updateMemberLocal(updated);
      showToast("Restored original profile pic!");
    } finally {
      setResettingId(null);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[#0e1017] pb-20 text-[#f5ebd8] md:pb-0">
      <SiteNav variant="dark" />

      {/* Hidden shared file picker for self avatar upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        onChange={handleFileChange}
        className="hidden"
      />

      <main className="relative mx-auto w-full max-w-5xl flex-1 px-4 pb-14 pt-6 sm:px-6 sm:pt-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-60 bg-[radial-gradient(ellipse_at_top,rgba(212,164,76,0.14),transparent_70%)]"
        />

        {/* Header */}
        <div className="relative mb-7 flex flex-wrap items-end justify-between gap-4 border-b border-[#d4a44c]/20 pb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#d4a44c]">
              The Founding Trio
            </p>
            <h1 className="mt-0.5 font-[family-name:var(--font-display)] text-2xl font-bold text-[#f5ebd8] sm:text-3xl">
              Shit Members
            </h1>
          </div>

          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#d4a44c]/35 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-[#f3cf82] transition hover:border-[#f3cf82]/70 hover:bg-white/10 active:scale-95"
          >
            <LogOut className="h-3.5 w-3.5" />
            Switch Shit
          </button>
        </div>

        {needsSetup && (
          <div className="relative mb-6 flex items-start gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div>
              Showing default squad portraits. To save custom profile pictures,
              run{" "}
              <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-amber-100">
                supabase/ChangeSet03.sql
              </code>{" "}
              in your Supabase SQL Editor.
            </div>
          </div>
        )}

        {error && (
          <div className="relative mb-6 rounded-2xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {error}
          </div>
        )}

        {/* 3-Member Gilded Portrait Grid */}
        <div className="relative grid grid-cols-1 gap-6 sm:grid-cols-3">
          {members.map((member) => {
            const isMe = activeMemberId === member.id;
            const isBusy = uploadingId === member.id || resettingId === member.id;
            const isCustomized =
              member.avatar_url !== member.default_avatar_url;

            return (
              <article
                key={member.id}
                className={`relative flex flex-col overflow-hidden rounded-[26px] border p-5 transition-all ${
                  isMe
                    ? "border-[#f3cf82]/70 bg-gradient-to-b from-[#1a1f30] via-[#151825] to-[#11131d] shadow-[0_0_40px_-12px_rgba(212,164,76,0.35)]"
                    : "border-[#d4a44c]/25 bg-[#151822] shadow-xl"
                }`}
              >
                {/* Logged-in indicator */}
                <div className="mb-3 flex min-h-[26px] items-center justify-between">
                  {isMe ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#8c2332] to-[#a92b3d] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#fff8ea] shadow-sm ring-1 ring-[#f3cf82]/40">
                      <Sparkles className="h-3 w-3 text-[#f3cf82]" />
                      You
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7c7468]">
                      Squad Member
                    </span>
                  )}

                  {member.role_label && (
                    <span className="text-[11px] font-medium text-[#a99f91]">
                      {member.role_label}
                    </span>
                  )}
                </div>

                {/* Portrait Frame */}
                <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-[#d4a44c]/35 bg-[#0e1017] shadow-inner">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={member.avatar_url}
                    alt={member.name}
                    className={`h-full w-full object-cover transition duration-500 ${
                      isBusy ? "scale-105 opacity-50 blur-[1px]" : ""
                    }`}
                  />

                  {isBusy && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/45 backdrop-blur-[2px]">
                      <Loader2 className="h-7 w-7 animate-spin text-[#f3cf82]" />
                      <span className="text-xs font-semibold text-[#f5ebd8]">
                        {uploadingId === member.id
                          ? "Updating pic..."
                          : "Restoring..."}
                      </span>
                    </div>
                  )}
                </div>

                {/* Member Name */}
                <div className="mt-4 text-center">
                  <h2
                    className={`font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight ${
                      isMe ? "gold-title-gradient" : "text-[#f5ebd8]"
                    }`}
                  >
                    {member.name}
                  </h2>
                </div>

                {/* Self-only profile pic controls */}
                <div className="mt-5 pt-4 border-t border-[#d4a44c]/15">
                  {isMe ? (
                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => triggerFilePicker(member)}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#e5b864]/45 bg-gradient-to-b from-[#a3293a] to-[#7d1d2b] px-4 py-2.5 text-xs font-semibold text-[#fff9ee] shadow-md transition hover:brightness-110 active:scale-[0.98] disabled:opacity-55"
                      >
                        <Camera className="h-4 w-4 text-[#f3cf82]" />
                        Change Profile Pic
                      </button>

                      {isCustomized && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleResetAvatar(member)}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[11px] font-semibold text-[#bfb4a2] transition hover:bg-white/10 hover:text-[#f5ebd8] disabled:opacity-50"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Reset to Default Pic
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-1.5 py-2 text-[11px] text-[#7c7468]">
                      <Lock className="h-3.5 w-3.5" />
                      <span>Only {member.name} can change this pic</span>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </main>

      {/* Confirmation Toast */}
      {toast && (
        <div className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 md:bottom-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#d4a44c]/50 bg-[#171b29] px-4 py-2.5 text-xs font-semibold text-[#f3cf82] shadow-2xl">
            <Check className="h-4 w-4 text-emerald-400" />
            {toast}
          </div>
        </div>
      )}

      <footer className="border-t border-[#d4a44c]/15 bg-[#0b0d13] py-5 text-center">
        <p className="font-[family-name:var(--font-display)] text-xs tracking-wide text-[#8c8275]">
          Holy Shit Squad &middot; Shit Members
        </p>
      </footer>
    </div>
  );
}
