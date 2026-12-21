"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { removeStorageUrlsBestEffort } from "@/lib/storage-cleanup";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import type { ActionResult, Chapter, ChapterBlock } from "@/lib/types";

const blockSchema = z.discriminatedUnion("type", [
  z.object({
    id: z.string().min(1),
    type: z.literal("text"),
    // Do NOT trim text content — preserve exact line breaks, spaces, and paragraphs
    content: z.string(),
  }),
  z.object({
    id: z.string().min(1),
    type: z.literal("image"),
    url: z.string().url(),
    caption: z.string().max(400).optional(),
  }),
]);

const chapterInputSchema = z.object({
  bookId: z.string().uuid("Invalid book ID."),
  // Keep heading verbatim (only verify it is not completely empty)
  heading: z
    .string()
    .refine((val) => val.trim().length > 0, "Chapter heading is required.")
    .refine((val) => val.length <= 300, "Chapter heading is too long."),
  blocks: z.array(blockSchema).min(1, "Add story text or at least one image."),
});

async function revalidateBookPaths(bookId: string) {
  const supabase = getSupabaseAdmin();
  const { data: book } = await supabase
    .from("books")
    .select("slug")
    .eq("id", bookId)
    .maybeSingle();

  revalidatePath("/");
  revalidatePath("/books");
  if (book?.slug) {
    revalidatePath(`/book/${book.slug}`);
  }
  revalidatePath("/hss-studio");
}

export async function createChapterAction(input: {
  bookId: string;
  heading: string;
  blocks: ChapterBlock[];
}): Promise<ActionResult<Chapter>> {
  const parsed = chapterInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid chapter data." };
  }

  try {
    const supabase = getSupabaseAdmin();

    const { data: lastChapter } = await supabase
      .from("chapters")
      .select("sort_order")
      .eq("book_id", parsed.data.bookId)
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();

    const nextOrder = typeof lastChapter?.sort_order === "number" ? lastChapter.sort_order + 1 : 0;

    const { data, error } = await supabase
      .from("chapters")
      .insert({
        book_id: parsed.data.bookId,
        heading: parsed.data.heading,
        sort_order: nextOrder,
        blocks: parsed.data.blocks,
      })
      .select("id, book_id, heading, sort_order, blocks, created_at, updated_at")
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message ?? "Could not create chapter." };
    }

    await revalidateBookPaths(parsed.data.bookId);

    return {
      ok: true,
      data: {
        ...data,
        blocks: parsed.data.blocks,
      },
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to create chapter." };
  }
}

export async function updateChapterAction(input: {
  id: string;
  bookId: string;
  heading: string;
  blocks: ChapterBlock[];
}): Promise<ActionResult<Chapter>> {
  const parsed = chapterInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid chapter data." };
  }

  try {
    const supabase = getSupabaseAdmin();

    const { data: existing } = await supabase
      .from("chapters")
      .select("blocks")
      .eq("id", input.id)
      .maybeSingle();

    const { data, error } = await supabase
      .from("chapters")
      .update({
        heading: parsed.data.heading,
        blocks: parsed.data.blocks,
      })
      .eq("id", input.id)
      .select("id, book_id, heading, sort_order, blocks, created_at, updated_at")
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message ?? "Could not update chapter." };
    }

    // Clean up any removed chapter images from storage
    if (Array.isArray(existing?.blocks)) {
      const nextUrls = new Set(
        parsed.data.blocks
          .filter((b): b is Extract<ChapterBlock, { type: "image" }> => b.type === "image")
          .map((b) => b.url)
      );
      const removedUrls = (existing.blocks as ChapterBlock[])
        .filter((b): b is Extract<ChapterBlock, { type: "image" }> => b?.type === "image")
        .map((b) => b.url)
        .filter((url) => !nextUrls.has(url));

      if (removedUrls.length > 0) {
        await removeStorageUrlsBestEffort(removedUrls);
      }
    }

    await revalidateBookPaths(parsed.data.bookId);

    return {
      ok: true,
      data: {
        ...data,
        blocks: parsed.data.blocks,
      },
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to update chapter." };
  }
}

export async function deleteChapterAction(
  chapterId: string,
  bookId: string
): Promise<ActionResult> {
  try {
    const supabase = getSupabaseAdmin();

    const { data: existing } = await supabase
      .from("chapters")
      .select("blocks")
      .eq("id", chapterId)
      .maybeSingle();

    const { error } = await supabase.from("chapters").delete().eq("id", chapterId);
    if (error) {
      return { ok: false, error: error.message };
    }

    if (Array.isArray(existing?.blocks)) {
      const urls = (existing.blocks as ChapterBlock[])
        .filter((b): b is Extract<ChapterBlock, { type: "image" }> => b?.type === "image")
        .map((b) => b.url);
      await removeStorageUrlsBestEffort(urls);
    }

    await revalidateBookPaths(bookId);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to delete chapter." };
  }
}

export async function reorderChaptersAction(
  bookId: string,
  orderedChapterIds: string[]
): Promise<ActionResult> {
  try {
    const supabase = getSupabaseAdmin();

    const updates = orderedChapterIds.map((id, index) =>
      supabase
        .from("chapters")
        .update({ sort_order: index })
        .eq("id", id)
        .eq("book_id", bookId)
    );

    const results = await Promise.all(updates);
    const failed = results.find((r) => r.error);
    if (failed?.error) {
      return { ok: false, error: failed.error.message };
    }

    await revalidateBookPaths(bookId);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to reorder chapters." };
  }
}
