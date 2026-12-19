import { AdminStudioClient } from "@/components/admin/AdminStudioClient";
import { getAllChaptersGroupedForAdmin } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AdminStudioPage() {
  const { books, chaptersByBook, feedbacks, error } =
    await getAllChaptersGroupedForAdmin();

  if (error) {
    return (
      <main className="mx-auto max-w-xl px-4 py-12">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 shadow-sm">
          <h1 className="text-lg font-semibold text-amber-950">
            Database Setup Required
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-amber-900">
            Could not load data from Supabase yet. Make sure you have run{" "}
            <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
              supabase/schema.sql
            </code>{" "}
            in your Supabase Dashboard &rarr; SQL Editor.
          </p>
          <p className="mt-3 rounded-lg bg-white/80 p-3 font-mono text-xs text-red-700 break-words">
            {error}
          </p>
        </div>
      </main>
    );
  }

  return (
    <AdminStudioClient
      initialBooks={books}
      initialChaptersByBook={chaptersByBook}
      initialFeedbacks={feedbacks}
    />
  );
}
