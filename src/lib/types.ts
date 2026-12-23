export interface TextBlock {
  id: string;
  type: "text";
  content: string;
}

export interface ImageBlock {
  id: string;
  type: "image";
  url: string;
  caption?: string;
}

export type ChapterBlock = TextBlock | ImageBlock;

export interface Book {
  id: string;
  slug: string;
  title: string;
  cover_image_url: string;
  description: string;
  created_at: string;
  updated_at: string;
  chapter_count?: number;
}

export interface Chapter {
  id: string;
  book_id: string;
  heading: string;
  sort_order: number;
  blocks: ChapterBlock[];
  created_at: string;
  updated_at: string;
}

export interface Feedback {
  id: string;
  book_id: string;
  chapter_id: string;
  book_name: string;
  chapter_name: string;
  username: string;
  message: string;
  created_at: string;
}

export interface GalleryAlbum {
  album_id: string;
  title: string;
  share_url: string;
  media_items_count: number;
  cover_photo_base_url: string;
  is_visible: boolean;
  sort_order: number;
  last_synced_at: string;
}

export interface GalleryMediaItem {
  id: string;
  baseUrl: string;
  width: number;
  height: number;
  isVideo: boolean;
  durationMs?: number;
  creationTime?: string;
  googlePhotosUrl: string;
}

export type SquadMemberId = "elder-shit" | "middle-shit" | "younger-shitty";

export interface SquadMember {
  id: SquadMemberId;
  name: string;
  role_label: string;
  avatar_url: string;
  default_avatar_url: string;
  sort_order: number;
  updated_at?: string;
}

export type QuoteSpeakerType =
  | "Elder Shit"
  | "Middle Shit"
  | "Younger Shitty"
  | "Other";

export interface SquadQuote {
  id: string;
  quote: string;
  speaker_type: QuoteSpeakerType;
  speaker_name: string;
  added_by: string;
  created_at: string;
}

export type RpsMove = "rock" | "paper" | "scissors";

export type SotmRoundOutcome = "winner" | "tiebreaker" | "draw";

export interface SotmRoundView {
  id: string;
  month_key: string;
  round_number: number;
  contenders: SquadMemberId[];
  status: "active" | "completed";
  outcome: SotmRoundOutcome | null;
  winner_id: SquadMemberId | null;
  advancing_ids: SquadMemberId[];
  eliminated_ids: SquadMemberId[];
  /** Contenders who have already submitted a move for this round */
  submitted_ids: SquadMemberId[];
  /**
   * Revealed moves:
   * - When status === "completed": contains every contender's move.
   * - When status === "active": contains ONLY the currently logged-in viewer's move (if submitted).
   */
  moves: Partial<Record<SquadMemberId, RpsMove>>;
  completed_at: string | null;
  created_at: string;
}

export interface SotmContestView {
  month_key: string;
  month_label: string;
  next_month_label: string;
  status: "active" | "completed";
  winner_id: SquadMemberId | null;
  completed_at: string | null;
  rounds: SotmRoundView[];
}

export interface SotmPastWinner {
  month_key: string;
  month_label: string;
  winner_id: SquadMemberId;
  completed_at: string | null;
}

export interface ActionResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
}
