import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookReaderClient } from "@/components/reader/BookReaderClient";
import { getBookWithChaptersBySlug } from "@/lib/queries";

export const dynamic = "force-dynamic";

interface BookPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ ch?: string }>;
}

export async function generateMetadata({
  params,
}: BookPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { book } = await getBookWithChaptersBySlug(slug);

  if (!book) {
    return { title: "Book Not Found" };
  }

  return {
    title: book.title,
    description: book.description || `Read ${book.title} on Holy Shit Squad.`,
  };
}

export default async function BookReadingPage({
  params,
  searchParams,
}: BookPageProps) {
  const { slug } = await params;
  const { ch } = await searchParams;

  const { book, chapters } = await getBookWithChaptersBySlug(slug);

  if (!book) {
    notFound();
  }

  return (
    <BookReaderClient
      book={book}
      chapters={chapters}
      initialChapterId={ch}
    />
  );
}
