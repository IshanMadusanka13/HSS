import { getSupabaseAdmin } from "@/lib/supabase/server";
import {
  DEFAULT_SQUAD_MEMBERS,
  getDefaultMemberById,
  isValidSquadMemberId,
  QUOTE_SPEAKER_OPTIONS,
} from "@/lib/squad-constants";
import type { QuoteSpeakerType, SquadMember, SquadQuote } from "@/lib/types";

export async function getSquadMembers(): Promise<{
  members: SquadMember[];
  needsSetup?: boolean;
  error?: string;
}> {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("squad_members")
      .select("id, name, role_label, avatar_url, default_avatar_url, sort_order, updated_at")
      .order("sort_order", { ascending: true });

    if (error) {
      return {
        members: DEFAULT_SQUAD_MEMBERS,
        needsSetup: true,
        error: error.message,
      };
    }

    if (!data || data.length === 0) {
      return { members: DEFAULT_SQUAD_MEMBERS };
    }

    const byId = new Map<string, SquadMember>();
    for (const row of data) {
      if (isValidSquadMemberId(row.id)) {
        const fallback = getDefaultMemberById(row.id);
        byId.set(row.id, {
          id: row.id,
          name: row.name || fallback.name,
          role_label: row.role_label || fallback.role_label,
          avatar_url: row.avatar_url || fallback.avatar_url,
          default_avatar_url: row.default_avatar_url || fallback.default_avatar_url,
          sort_order:
            typeof row.sort_order === "number" ? row.sort_order : fallback.sort_order,
          updated_at: row.updated_at,
        });
      }
    }

    const merged = DEFAULT_SQUAD_MEMBERS.map(
      (def) => byId.get(def.id) ?? def
    );

    return { members: merged };
  } catch (err) {
    return {
      members: DEFAULT_SQUAD_MEMBERS,
      needsSetup: true,
      error:
        err instanceof Error ? err.message : "Failed to load squad members.",
    };
  }
}

export async function getSquadQuotes(): Promise<{
  quotes: SquadQuote[];
  needsSetup?: boolean;
  error?: string;
}> {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("squad_quotes")
      .select("id, quote, speaker_type, speaker_name, added_by, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      return {
        quotes: [],
        needsSetup: true,
        error: error.message,
      };
    }

    const quotes: SquadQuote[] = (data ?? []).map((row) => ({
      id: row.id,
      quote: row.quote,
      speaker_type: (QUOTE_SPEAKER_OPTIONS.includes(
        row.speaker_type as QuoteSpeakerType
      )
        ? row.speaker_type
        : "Other") as QuoteSpeakerType,
      speaker_name: row.speaker_name,
      added_by: row.added_by ?? "",
      created_at: row.created_at,
    }));

    return { quotes };
  } catch (err) {
    return {
      quotes: [],
      needsSetup: true,
      error: err instanceof Error ? err.message : "Failed to load quotes.",
    };
  }
}
