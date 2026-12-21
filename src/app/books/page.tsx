import type { Metadata } from "next";
import { BookOpen } from "lucide-react";
import { BookCard } from "@/components/bookshelf/BookCard";
import { SiteNav } from "@/components/layout/SiteNav";
import { getAllBooks } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shit Books",
  description: "Explore and read original story books from Holy Shit Squad.",
};

export default async function ShitBooksPage() {
  const { books, error } = await getAllBooks();

  return (
    <div className="shelf-glow flex min-h-dvh flex-col bg-[#efe9dd] pb-20 text-[#241e1c] md:pb-0">
      <SiteNav variant="light" />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-12 pt-6 sm:px-6 sm:pt-8">
        <div className="mb-6 flex items-end justify-between border-b border-[#e2d9c8] pb-3.5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#8c2332]">
              The Library Vault
            </p>
            <h1 className="mt-0.5 font-[family-name:var(--font-display)] text-2xl font-bold text-[#241e1c] sm:text-3xl">
              Shit Books
            </h1>
          </div>
          {books.length > 0 && (
            <span className="rounded-full border border-[#e2d9c8] bg-[#fdfbf7] px-3 py-1 text-xs font-medium text-[#6e645c]">
              {books.length} {books.length === 1 ? "Book" : "Books"}
            </span>
          )}
        </div>

        {error ? (
          <div className="mx-auto my-12 max-w-md rounded-2xl border border-[#e2d9c8] bg-[#fdfbf7] p-6 text-center shadow-xs">
            <p className="font-[family-name:var(--font-display)] text-lg font-semibold text-[#241e1c]">
              Library is getting ready
            </p>
            <p className="mt-2 text-sm text-[#6e645c]">
              Stories are temporarily unavailable. Please check back in a moment.
            </p>
          </div>
        ) : books.length === 0 ? (
          <div className="mx-auto my-14 max-w-sm rounded-2xl border border-[#e2d9c8] bg-[#fdfbf7] px-6 py-12 text-center shadow-xs">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f5efe4] text-[#8c2332]">
              <BookOpen className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-[family-name:var(--font-display)] text-xl font-semibold text-[#241e1c]">
              The shelves are waiting
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#6e645c]">
              New story books will appear here as soon as they are published.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-10 md:grid-cols-4 lg:grid-cols-5">
            {books.map((book, index) => (
              <BookCard key={book.id} book={book} priority={index < 4} />
            ))}
          </div>
        )}
      </main>

      <footer className="border-t border-[#e2d9c8]/80 bg-[#f5efe4]/60 py-5 text-center">
        <p className="font-[family-name:var(--font-display)] text-xs tracking-wide text-[#6e645c]">
          Holy Shit Squad &middot; Shit Books
        </p>
      </footer>
    </div>
  );
}
