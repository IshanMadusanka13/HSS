import Image from "next/image";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="hero-tapestry-bg flex min-h-dvh flex-col items-center justify-center px-6 text-center text-[#f5ebd8]">
      <div className="max-w-sm rounded-2xl border border-[#d4a44c]/30 bg-[#141722]/90 p-8 shadow-2xl backdrop-blur-xs">
        <div className="relative mx-auto h-16 w-16 overflow-hidden rounded-full border border-[#d4a44c]/60 shadow-md">
          <Image
            src="/logo.jpg"
            alt="Holy Shit Squad"
            fill
            sizes="64px"
            className="object-cover"
          />
        </div>
        <h1 className="mt-4 font-[family-name:var(--font-display)] text-2xl font-bold text-[#f3cf82]">
          Page Not Found
        </h1>
        <p className="mt-2 font-serif text-sm text-[#bdb2a1]">
          The page you are looking for isn&rsquo;t in our chronicles.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-xl bg-[#8c2332] px-5 py-2.5 text-sm font-semibold text-[#fdfbf7] transition hover:bg-[#751d2a]"
          >
            Go Home
          </Link>
          <Link
            href="/books"
            className="inline-flex items-center justify-center rounded-xl border border-[#d4a44c]/35 px-4 py-2.5 text-sm font-semibold text-[#f3cf82] transition hover:bg-white/5"
          >
            Shit Books
          </Link>
        </div>
      </div>
    </main>
  );
}
