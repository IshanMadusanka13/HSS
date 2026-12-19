import Link from "next/link";
import { BookOpen } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#efe9dd] px-6 text-center text-[#241e1c]">
      <div className="max-w-sm rounded-2xl border border-[#e2d9c8] bg-[#fdfbf7] p-8 shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f5efe4] text-[#8c2332]">
          <BookOpen className="h-6 w-6" />
        </div>
        <h1 className="mt-4 font-[family-name:var(--font-display)] text-2xl font-bold">
          Page Not Found
        </h1>
        <p className="mt-2 text-sm text-[#6e645c]">
          The story you are looking for isn&rsquo;t on this shelf.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-[#8c2332] px-5 py-2.5 text-sm font-semibold text-[#fdfbf7] transition hover:bg-[#751d2a]"
        >
          Back to Library
        </Link>
      </div>
    </main>
  );
}
