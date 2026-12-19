import Image from "next/image";
import Link from "next/link";
import type { Book } from "@/lib/types";

interface BookCardProps {
  book: Book;
  priority?: boolean;
}

export function BookCard({ book, priority = false }: BookCardProps) {
  const count = book.chapter_count ?? 0;

  return (
    <Link
      href={`/book/${book.slug}`}
      className="group flex flex-col focus:outline-none"
    >
      {/* Tactile 3D Book Cover */}
      <div className="pr-2">
        <div className="book-cover-3d relative aspect-[2/3] w-full overflow-hidden bg-[#d8cebc]">
          <Image
            src={book.cover_image_url}
            alt={book.title}
            fill
            priority={priority}
            sizes="(max-width: 640px) 46vw, (max-width: 1024px) 30vw, 20vw"
            className="object-cover"
          />
        </div>
      </div>

      {/* Book Name cleanly below the cover */}
      <div className="mt-3 pr-2">
        <h2 className="line-clamp-2 font-[family-name:var(--font-display)] text-[15px] font-semibold leading-snug text-[#241e1c] transition-colors group-hover:text-[#8c2332] sm:text-base">
          {book.title}
        </h2>
        <p className="mt-0.5 text-xs text-[#6e645c]">
          {count === 0
            ? "Coming soon"
            : `${count} ${count === 1 ? "chapter" : "chapters"}`}
        </p>
      </div>
    </Link>
  );
}
