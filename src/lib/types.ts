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

export interface ActionResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
}
