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
  media_items_count: number;
  cover_photo_base_url: string;
  is_visible: boolean;
  sort_order: number;
  last_synced_at: string;
}

export interface GalleryMediaItem {
  id: string;
  filename: string;
  mimeType: string;
  baseUrl: string;
  isVideo: boolean;
  width: number;
  height: number;
  creationTime?: string;
  description?: string;
  videoStatus?: string;
}

export interface GalleryConnectionStatus {
  connected: boolean;
  email: string;
  needsSetup?: boolean;
  error?: string;
}

export interface ActionResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
}
