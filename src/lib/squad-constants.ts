import type {
  QuoteSpeakerType,
  SquadMember,
  SquadMemberId,
} from "@/lib/types";

export const SQUAD_COOKIE_NAME = "hss_member";
export const SQUAD_STORAGE_KEY = "hss_active_member";

export const DEFAULT_SQUAD_MEMBERS: SquadMember[] = [
  {
    id: "elder-shit",
    name: "Elder Shit",
    role_label: "Elder Brother",
    avatar_url: "/Elder Shit Animated.jpeg",
    default_avatar_url: "/Elder Shit Animated.jpeg",
    sort_order: 0,
  },
  {
    id: "middle-shit",
    name: "Middle Shit",
    role_label: "Younger Brother",
    avatar_url: "/Middle Shit Animated.jpeg",
    default_avatar_url: "/Middle Shit Animated.jpeg",
    sort_order: 1,
  },
  {
    id: "younger-shitty",
    name: "Younger Shitty",
    role_label: "Youngest Sister",
    avatar_url: "/Younger Shitty Animated.jpeg",
    default_avatar_url: "/Younger Shitty Animated.jpeg",
    sort_order: 2,
  },
];

export const QUOTE_SPEAKER_OPTIONS: QuoteSpeakerType[] = [
  "Elder Shit",
  "Middle Shit",
  "Younger Shitty",
  "Other",
];

export function isValidSquadMemberId(value: unknown): value is SquadMemberId {
  return (
    value === "elder-shit" ||
    value === "middle-shit" ||
    value === "younger-shitty"
  );
}

export function getDefaultMemberById(id: SquadMemberId): SquadMember {
  return (
    DEFAULT_SQUAD_MEMBERS.find((m) => m.id === id) ?? DEFAULT_SQUAD_MEMBERS[0]
  );
}
