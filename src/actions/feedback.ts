"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

const feedbackSchema = z.object({
  bookId: z.string().uuid("Invalid book."),
  chapterId: z.string().uuid("Invalid chapter."),
  username: z.string().trim().min(1, "Please enter your name.").max(80, "Name is too long."),
  message: z
    .string()
    .trim()
    .min(1, "Please write your feedback.")
    .max(3000, "Feedback is too long (max 3000 characters)."),
});

export async function submitFeedbackAction(input: {
  bookId: string;
  chapterId: string;
  username: string;
  message: string;
}): Promise<ActionResult> {
  const parsed = feedbackSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid feedback." };
  }

  try {
    const supabase = getSupabaseAdmin();

    // Auto-capture authoritative Book Name and Chapter Heading from the database
    const [bookRes, chapterRes] = await Promise.all([
      supabase.from("books").select("title").eq("id", parsed.data.bookId).maybeSingle(),
      supabase
        .from("chapters")
        .select("heading")
        .eq("id", parsed.data.chapterId)
        .eq("book_id", parsed.data.bookId)
        .maybeSingle(),
    ]);

    if (bookRes.error || !bookRes.data) {
      return { ok: false, error: "Book not found." };
    }
    if (chapterRes.error || !chapterRes.data) {
      return { ok: false, error: "Chapter not found." };
    }

    const { error } = await supabase.from("feedbacks").insert({
      book_id: parsed.data.bookId,
      chapter_id: parsed.data.chapterId,
      book_name: bookRes.data.title,
      chapter_name: chapterRes.data.heading,
      username: parsed.data.username,
      message: parsed.data.message,
    });

    if (error) {
      return { ok: false, error: error.message };
    }

    revalidatePath("/hss-studio");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Could not send feedback." };
  }
}

export async function deleteFeedbackAction(feedbackId: string): Promise<ActionResult> {
  if (!feedbackId) {
    return { ok: false, error: "Feedback ID is required." };
  }

  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from("feedbacks").delete().eq("id", feedbackId);
    if (error) {
      return { ok: false, error: error.message };
    }

    revalidatePath("/hss-studio");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Could not delete feedback." };
  }
}
