import { BookOpen } from "lucide-react";
import { BookCard } from "@/components/bookshelf/BookCard";
import { getAllBooks } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { books, error } = await getAllBooks();

  return (
    <div className="shelf-glow flex min-h-dvh flex-col bg-[#efe9dd] text-[#241e1c]">
      {/* Compact Mobile-First Header */}
      <header className="sticky top-0 z-30 border-b border-[#e2d9c8]/90 bg-[#fdfbf7]/92 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#8c2332] text-[#fdfbf7] shadow-xs">
              <BookOpen className="h-4 w-4" />
            </span>
            <span className="font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-[#241e1c] sm:text-xl">
              Holy Shit Squad
            </span>
          </div>

          {books.length > 0 && (
            <span className="rounded-full border border-[#e2d9c8] bg-[#f5efe4] px-2.5 py-1 text-[11px] font-medium text-[#6e645c]">
              {books.length} {books.length === 1 ? "Book" : "Books"}
            </span>
          )}
        </div>
      </header>

      {/* Bookshelf Content */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-14 pt-6 sm:px-6 sm:pt-8">
        <div className="mb-6 flex items-end justify-between border-b border-[#e2d9c8] pb-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8c2332]">
              Library
            </p>
            <h1 className="mt-0.5 font-[family-name:var(--font-display)] text-2xl font-bold text-[#241e1c] sm:text-3xl">
              Available Books
            </h1>
          </div>
          <span className="hidden text-xs italic text-[#6e645c] sm:inline">
            Select a book to begin reading
          </span>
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

      {/* Clean Minimal Footer */}
      <footer className="border-t border-[#e2d9c8]/80 bg-[#f5efe4]/60 py-5 text-center">
        <p className="font-[family-name:var(--font-display)] text-xs tracking-wide text-[#6e645c]">
          Holy Shit Squad
        </p>
      </footer>
    </div>
  );
}
