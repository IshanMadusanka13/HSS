"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import {
  getDefaultMemberById,
  isValidSquadMemberId,
  QUOTE_SPEAKER_OPTIONS,
  SQUAD_COOKIE_NAME,
} from "@/lib/squad-constants";
import { removeStorageUrlsBestEffort } from "@/lib/storage-cleanup";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import type {
  ActionResult,
  QuoteSpeakerType,
  SquadMember,
  SquadMemberId,
  SquadQuote,
} from "@/lib/types";

export async function updateMemberAvatarAction(input: {
  memberId: SquadMemberId;
  avatarUrl: string;
}): Promise<ActionResult<SquadMember>> {
  try {
    if (!isValidSquadMemberId(input.memberId)) {
      return { ok: false, error: "Invalid squad member." };
    }

    const cookieStore = await cookies();
    const loggedInId = cookieStore.get(SQUAD_COOKIE_NAME)?.value;
    if (loggedInId !== input.memberId) {
      return {
        ok: false,
        error: "You can only change your own profile picture.",
      };
    }

    const cleanUrl = input.avatarUrl.trim();
    if (!cleanUrl) {
      return { ok: false, error: "Missing uploaded image URL." };
    }

    const supabase = getSupabaseAdmin();
    const def = getDefaultMemberById(input.memberId);

    const { data: existing } = await supabase
      .from("squad_members")
      .select("avatar_url")
      .eq("id", input.memberId)
      .maybeSingle();

    const { data, error } = await supabase
      .from("squad_members")
      .upsert(
        {
          id: def.id,
          name: def.name,
          role_label: def.role_label,
          avatar_url: cleanUrl,
          default_avatar_url: def.default_avatar_url,
          sort_order: def.sort_order,
        },
        { onConflict: "id" }
      )
      .select("id, name, role_label, avatar_url, default_avatar_url, sort_order, updated_at")
      .single();

    if (error || !data) {
      return {
        ok: false,
        error:
          error?.message ??
          "Could not save profile picture. Make sure ChangeSet03.sql has been run in Supabase.",
      };
    }

    // Best-effort cleanup of previous custom Supabase Storage avatar
    if (existing?.avatar_url && existing.avatar_url !== cleanUrl) {
      await removeStorageUrlsBestEffort([existing.avatar_url]);
    }

    revalidatePath("/");
    revalidatePath("/members");
    revalidatePath("/quotes");

    return { ok: true, data: data as SquadMember };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to update profile picture.",
    };
  }
}

export async function resetMemberAvatarAction(
  memberId: SquadMemberId
): Promise<ActionResult<SquadMember>> {
  try {
    if (!isValidSquadMemberId(memberId)) {
      return { ok: false, error: "Invalid squad member." };
    }

    const cookieStore = await cookies();
    const loggedInId = cookieStore.get(SQUAD_COOKIE_NAME)?.value;
    if (loggedInId !== memberId) {
      return {
        ok: false,
        error: "You can only reset your own profile picture.",
      };
    }

    const supabase = getSupabaseAdmin();
    const def = getDefaultMemberById(memberId);

    const { data: existing } = await supabase
      .from("squad_members")
      .select("avatar_url")
      .eq("id", memberId)
      .maybeSingle();

    const { data, error } = await supabase
      .from("squad_members")
      .upsert(
        {
          id: def.id,
          name: def.name,
          role_label: def.role_label,
          avatar_url: def.default_avatar_url,
          default_avatar_url: def.default_avatar_url,
          sort_order: def.sort_order,
        },
        { onConflict: "id" }
      )
      .select("id, name, role_label, avatar_url, default_avatar_url, sort_order, updated_at")
      .single();

    if (error || !data) {
      return {
        ok: false,
        error: error?.message ?? "Could not reset profile picture.",
      };
    }

    if (
      existing?.avatar_url &&
      existing.avatar_url !== def.default_avatar_url
    ) {
      await removeStorageUrlsBestEffort([existing.avatar_url]);
    }

    revalidatePath("/");
    revalidatePath("/members");
    revalidatePath("/quotes");

    return { ok: true, data: data as SquadMember };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to reset profile picture.",
    };
  }
}

export async function addQuoteAction(input: {
  quote: string;
  speakerType: QuoteSpeakerType;
  otherName?: string;
}): Promise<ActionResult<SquadQuote>> {
  try {
    const cleanQuote = input.quote.trim();
    if (!cleanQuote) {
      return { ok: false, error: "Please enter the quote." };
    }
    if (cleanQuote.length > 1000) {
      return {
        ok: false,
        error: "Quote is too long (max 1000 characters).",
      };
    }

    if (!QUOTE_SPEAKER_OPTIONS.includes(input.speakerType)) {
      return { ok: false, error: "Please select who said it." };
    }

    let speakerName: string = input.speakerType;
    if (input.speakerType === "Other") {
      const custom = (input.otherName ?? "").trim();
      if (!custom) {
        return {
          ok: false,
          error: "Please specify the name of the person who said it.",
        };
      }
      if (custom.length > 80) {
        return {
          ok: false,
          error: "Name must be 80 characters or fewer.",
        };
      }
      speakerName = custom;
    }

    const cookieStore = await cookies();
    const rawMemberId = cookieStore.get(SQUAD_COOKIE_NAME)?.value;
    const addedBy = isValidSquadMemberId(rawMemberId)
      ? getDefaultMemberById(rawMemberId).name
      : "";

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("squad_quotes")
      .insert({
        quote: cleanQuote,
        speaker_type: input.speakerType,
        speaker_name: speakerName,
        added_by: addedBy,
      })
      .select("id, quote, speaker_type, speaker_name, added_by, created_at")
      .single();

    if (error || !data) {
      return {
        ok: false,
        error:
          error?.message ??
          "Could not save quote. Make sure ChangeSet03.sql has been run in Supabase.",
      };
    }

    revalidatePath("/");
    revalidatePath("/quotes");

    return { ok: true, data: data as SquadQuote };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save quote.",
    };
  }
}

export async function deleteQuoteAction(quoteId: string): Promise<ActionResult> {
  try {
    if (!quoteId) {
      return { ok: false, error: "Missing quote ID." };
    }

    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from("squad_quotes")
      .delete()
      .eq("id", quoteId);

    if (error) {
      return { ok: false, error: error.message };
    }

    revalidatePath("/");
    revalidatePath("/quotes");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to delete quote.",
    };
  }
}
