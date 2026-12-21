import { AdminStudioClient } from "@/components/admin/AdminStudioClient";
import { getAdminGalleryAlbums } from "@/lib/google-photos";
import { getAllChaptersGroupedForAdmin } from "@/lib/queries";

export const dynamic = "force-dynamic";

interface AdminStudioPageProps {
  searchParams: Promise<{ tab?: string; google?: string; msg?: string }>;
}

export default async function AdminStudioPage({
  searchParams,
}: AdminStudioPageProps) {
  const params = await searchParams;
  const [booksData, galleryData] = await Promise.all([
    getAllChaptersGroupedForAdmin(),
    getAdminGalleryAlbums(),
  ]);

  if (booksData.error) {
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
            and{" "}
            <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
              supabase/ChangeSet01.sql
            </code>{" "}
            in your Supabase Dashboard &rarr; SQL Editor.
          </p>
          <p className="mt-3 rounded-lg bg-white/80 p-3 font-mono text-xs text-red-700 break-words">
            {booksData.error}
          </p>
        </div>
      </main>
    );
  }

  const initialTab =
    params.tab === "gallery"
      ? "gallery"
      : params.tab === "feedback"
        ? "feedback"
        : "books";

  const galleryBanner =
    params.google === "connected"
      ? {
          type: "success" as const,
          text: "Google Photos connected and albums synced! Check the albums you want to show in Shit Gallery.",
        }
      : params.google === "error"
        ? {
            type: "error" as const,
            text: params.msg || "Could not connect to Google Photos.",
          }
        : null;

  return (
    <AdminStudioClient
      initialBooks={booksData.books}
      initialChaptersByBook={booksData.chaptersByBook}
      initialFeedbacks={booksData.feedbacks}
      initialGalleryAlbums={galleryData.albums}
      initialGalleryConnection={galleryData.connection}
      initialTab={initialTab}
      galleryBanner={galleryBanner}
    />
  );
}
