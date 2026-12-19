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

export interface ActionResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
}
