import { getSupabaseAdmin, getSupabasePublic } from "@/lib/supabase/server";
import type { Book, Chapter, ChapterBlock, Feedback } from "@/lib/types";

function normalizeBlocks(raw: unknown): ChapterBlock[] {
  if (!Array.isArray(raw)) return [];
  const blocks: ChapterBlock[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    if (record.type === "text" && typeof record.content === "string") {
      blocks.push({
        id: typeof record.id === "string" ? record.id : `txt-${blocks.length}`,
        type: "text",
        content: record.content,
      });
    } else if (record.type === "image" && typeof record.url === "string") {
      blocks.push({
        id: typeof record.id === "string" ? record.id : `img-${blocks.length}`,
        type: "image",
        url: record.url,
        caption: typeof record.caption === "string" ? record.caption : "",
      });
    }
  }
  return blocks;
}

export async function getAllBooks(): Promise<{ books: Book[]; error?: string }> {
  try {
    const supabase = getSupabasePublic();
    const { data, error } = await supabase
      .from("books")
      .select("id, slug, title, cover_image_url, description, created_at, updated_at, chapters(count)")
      .order("created_at", { ascending: false });

    if (error) {
      return { books: [], error: error.message };
    }

    const books: Book[] = (data ?? []).map((row) => {
      const chaptersMeta = row.chapters as unknown as Array<{ count: number }> | undefined;
      return {
        id: row.id,
        slug: row.slug,
        title: row.title,
        cover_image_url: row.cover_image_url,
        description: row.description ?? "",
        created_at: row.created_at,
        updated_at: row.updated_at,
        chapter_count: chaptersMeta?.[0]?.count ?? 0,
      };
    });

    return { books };
  } catch (err) {
    return {
      books: [],
      error: err instanceof Error ? err.message : "Failed to load books.",
    };
  }
}

export async function getBookWithChaptersBySlug(
  slug: string
): Promise<{ book: Book | null; chapters: Chapter[]; error?: string }> {
  try {
    const supabase = getSupabasePublic();
    const { data: bookRow, error: bookError } = await supabase
      .from("books")
      .select("id, slug, title, cover_image_url, description, created_at, updated_at")
      .eq("slug", slug)
      .maybeSingle();

    if (bookError) {
      return { book: null, chapters: [], error: bookError.message };
    }

    if (!bookRow) {
      return { book: null, chapters: [] };
    }

    const { data: chapterRows, error: chapterError } = await supabase
      .from("chapters")
      .select("id, book_id, heading, sort_order, blocks, created_at, updated_at")
      .eq("book_id", bookRow.id)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });

    if (chapterError) {
      return { book: null, chapters: [], error: chapterError.message };
    }

    const chapters: Chapter[] = (chapterRows ?? []).map((row) => ({
      id: row.id,
      book_id: row.book_id,
      heading: row.heading,
      sort_order: row.sort_order,
      blocks: normalizeBlocks(row.blocks),
      created_at: row.created_at,
      updated_at: row.updated_at,
    }));

    return {
      book: {
        ...bookRow,
        description: bookRow.description ?? "",
        chapter_count: chapters.length,
      },
      chapters,
    };
  } catch (err) {
    return {
      book: null,
      chapters: [],
      error: err instanceof Error ? err.message : "Failed to load book.",
    };
  }
}

export async function getAllChaptersGroupedForAdmin(): Promise<{
  books: Book[];
  chaptersByBook: Record<string, Chapter[]>;
  feedbacks: Feedback[];
  error?: string;
}> {
  try {
    const supabase = getSupabaseAdmin();

    const [booksRes, chaptersRes, feedbacksRes] = await Promise.all([
      supabase
        .from("books")
        .select("id, slug, title, cover_image_url, description, created_at, updated_at")
        .order("created_at", { ascending: false }),
      supabase
        .from("chapters")
        .select("id, book_id, heading, sort_order, blocks, created_at, updated_at")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("feedbacks")
        .select("id, book_id, chapter_id, book_name, chapter_name, username, message, created_at")
        .order("created_at", { ascending: false }),
    ]);

    if (booksRes.error) {
      return { books: [], chaptersByBook: {}, feedbacks: [], error: booksRes.error.message };
    }
    if (chaptersRes.error) {
      return { books: [], chaptersByBook: {}, feedbacks: [], error: chaptersRes.error.message };
    }
    if (feedbacksRes.error) {
      return { books: [], chaptersByBook: {}, feedbacks: [], error: feedbacksRes.error.message };
    }

    const chaptersByBook: Record<string, Chapter[]> = {};
    for (const row of chaptersRes.data ?? []) {
      const ch: Chapter = {
        id: row.id,
        book_id: row.book_id,
        heading: row.heading,
        sort_order: row.sort_order,
        blocks: normalizeBlocks(row.blocks),
        created_at: row.created_at,
        updated_at: row.updated_at,
      };
      if (!chaptersByBook[ch.book_id]) {
        chaptersByBook[ch.book_id] = [];
      }
      chaptersByBook[ch.book_id].push(ch);
    }

    const books: Book[] = (booksRes.data ?? []).map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      cover_image_url: row.cover_image_url,
      description: row.description ?? "",
      created_at: row.created_at,
      updated_at: row.updated_at,
      chapter_count: chaptersByBook[row.id]?.length ?? 0,
    }));

    const feedbacks: Feedback[] = (feedbacksRes.data ?? []).map((row) => ({
      id: row.id,
      book_id: row.book_id,
      chapter_id: row.chapter_id,
      book_name: row.book_name,
      chapter_name: row.chapter_name,
      username: row.username,
      message: row.message,
      created_at: row.created_at,
    }));

    return { books, chaptersByBook, feedbacks };
  } catch (err) {
    return {
      books: [],
      chaptersByBook: {},
      feedbacks: [],
      error: err instanceof Error ? err.message : "Failed to load admin data.",
    };
  }
}
