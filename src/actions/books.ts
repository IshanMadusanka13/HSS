"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSlug } from "@/lib/slug";
import { removeStorageUrlsBestEffort } from "@/lib/storage-cleanup";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import type { ActionResult, Book, ChapterBlock } from "@/lib/types";

const bookSchema = z.object({
  title: z.string().trim().min(1, "Book name is required.").max(200),
  coverImageUrl: z.string().trim().url("Please upload a cover picture."),
  description: z.string().max(1000).optional().default(""),
});

export async function createBookAction(input: {
  title: string;
  coverImageUrl: string;
  description?: string;
}): Promise<ActionResult<Book>> {
  const parsed = bookSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid book details." };
  }

  try {
    const supabase = getSupabaseAdmin();
    const slug = createSlug(parsed.data.title);

    const { data, error } = await supabase
      .from("books")
      .insert({
        slug,
        title: parsed.data.title,
        cover_image_url: parsed.data.coverImageUrl,
        description: parsed.data.description,
      })
      .select("id, slug, title, cover_image_url, description, created_at, updated_at")
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message ?? "Could not create book." };
    }

    revalidatePath("/");
    revalidatePath("/books");
    revalidatePath("/hss-studio");

    return {
      ok: true,
      data: {
        ...data,
        description: data.description ?? "",
        chapter_count: 0,
      },
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to create book." };
  }
}

export async function updateBookAction(input: {
  id: string;
  title: string;
  coverImageUrl: string;
  description?: string;
}): Promise<ActionResult<Book>> {
  const parsed = bookSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid book details." };
  }

  try {
    const supabase = getSupabaseAdmin();

    const { data: existing } = await supabase
      .from("books")
      .select("slug, cover_image_url")
      .eq("id", input.id)
      .maybeSingle();

    const { data, error } = await supabase
      .from("books")
      .update({
        title: parsed.data.title,
        cover_image_url: parsed.data.coverImageUrl,
        description: parsed.data.description,
      })
      .eq("id", input.id)
      .select("id, slug, title, cover_image_url, description, created_at, updated_at")
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message ?? "Could not update book." };
    }

    if (
      existing?.cover_image_url &&
      existing.cover_image_url !== parsed.data.coverImageUrl
    ) {
      await removeStorageUrlsBestEffort([existing.cover_image_url]);
    }

    revalidatePath("/");
    revalidatePath("/books");
    revalidatePath(`/book/${data.slug}`);
    revalidatePath("/hss-studio");

    return {
      ok: true,
      data: {
        ...data,
        description: data.description ?? "",
      },
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to update book." };
  }
}

export async function deleteBookAction(bookId: string): Promise<ActionResult> {
  if (!bookId) {
    return { ok: false, error: "Book ID is required." };
  }

  try {
    const supabase = getSupabaseAdmin();

    const { data: book } = await supabase
      .from("books")
      .select("slug, cover_image_url")
      .eq("id", bookId)
      .maybeSingle();

    const { data: chapters } = await supabase
      .from("chapters")
      .select("blocks")
      .eq("book_id", bookId);

    const urlsToClean: string[] = [];
    if (book?.cover_image_url) {
      urlsToClean.push(book.cover_image_url);
    }
    for (const ch of chapters ?? []) {
      if (Array.isArray(ch.blocks)) {
        for (const blk of ch.blocks as ChapterBlock[]) {
          if (blk?.type === "image" && typeof blk.url === "string") {
            urlsToClean.push(blk.url);
          }
        }
      }
    }

    const { error } = await supabase.from("books").delete().eq("id", bookId);
    if (error) {
      return { ok: false, error: error.message };
    }

    await removeStorageUrlsBestEffort(urlsToClean);

    revalidatePath("/");
    revalidatePath("/books");
    if (book?.slug) {
      revalidatePath(`/book/${book.slug}`);
    }
    revalidatePath("/hss-studio");

    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to delete book." };
  }
}
