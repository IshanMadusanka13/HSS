import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Crown, Images, Quote, Sparkles, Users } from "lucide-react";
import { SiteNav } from "@/components/layout/SiteNav";
import { getVisibleGalleryAlbums } from "@/lib/google-photos-shared";
import { getAllBooks } from "@/lib/queries";
import { getCurrentMonthSotmSummary } from "@/lib/sotm";
import { getSquadMembers, getSquadQuotes } from "@/lib/squad";

export const dynamic = "force-dynamic";

function CornerFiligree({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={`h-7 w-7 text-[#d4a44c] ${className}`}
    >
      <path
        d="M2 34V10C2 5.58 5.58 2 10 2H34"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M7 28V12C7 9.24 9.24 7 12 7H28"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeOpacity="0.6"
      />
      <circle cx="11.5" cy="11.5" r="2" fill="currentColor" />
    </svg>
  );
}

const EMBERS = [
  { left: "12%", top: "78%", size: "h-1.5 w-1.5", dur: "6.5s", delay: "0s" },
  { left: "26%", top: "64%", size: "h-1 w-1", dur: "8s", delay: "1.4s" },
  { left: "44%", top: "82%", size: "h-1.5 w-1.5", dur: "7.2s", delay: "2.3s" },
  { left: "68%", top: "72%", size: "h-1 w-1", dur: "6.8s", delay: "0.8s" },
  { left: "84%", top: "80%", size: "h-1.5 w-1.5", dur: "7.8s", delay: "1.9s" },
  { left: "77%", top: "48%", size: "h-1 w-1", dur: "9s", delay: "3.1s" },
];

export default async function HomePage() {
  const [booksResult, galleryResult, membersResult, quotesResult, sotmSummary] =
    await Promise.all([
      getAllBooks(),
      getVisibleGalleryAlbums(),
      getSquadMembers(),
      getSquadQuotes(),
      getCurrentMonthSotmSummary(),
    ]);

  const books = booksResult.books;
  const albums = galleryResult.albums;
  const members = membersResult.members;
  const quotes = quotesResult.quotes;
  const latestQuote = quotes[0] ?? null;
  const sotmWinner = sotmSummary.winner_id
    ? (members.find((m) => m.id === sotmSummary.winner_id) ?? null)
    : null;
  const featuredBooks = books.slice(0, 6);
  const featuredAlbums = albums.slice(0, 6);

  return (
    <div className="hero-tapestry-bg relative flex min-h-dvh flex-col overflow-x-hidden pb-20 text-[#f5ebd8] md:pb-0">
      {/* Subtle parchment grain overlay */}
      <div
        aria-hidden="true"
        className="parchment-grain pointer-events-none fixed inset-0 z-0 opacity-65"
      />

      <SiteNav variant="dark" />

      <main className="relative z-10 flex-1">
        {/* ================================================================
            SECTION 1: ILLUMINATED HERALDIC HERO SHOWCASE (Mobile-First)
           ================================================================ */}
        <section className="relative mx-auto max-w-5xl px-4 pb-10 pt-7 sm:px-6 sm:pb-16 sm:pt-12">
          {/* Floating golden embers */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            {EMBERS.map((e, i) => (
              <span
                key={i}
                style={
                  {
                    left: e.left,
                    top: e.top,
                    "--ember-duration": e.dur,
                    "--ember-delay": e.delay,
                  } as React.CSSProperties
                }
                className={`ember-dot absolute rounded-full bg-[#f3cf82] blur-[0.4px] ${e.size}`}
              />
            ))}
          </div>

          <div className="flex flex-col items-center text-center">
            {/* Heraldic eyebrow */}
            <div className="inline-flex items-center gap-2 rounded-full border border-[#d4a44c]/35 bg-[#151824]/80 px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#f3cf82] shadow-sm backdrop-blur-xs">
              <Sparkles className="h-3 w-3 text-[#d4a44c]" />
              <span>The Official Chronicle</span>
              <Sparkles className="h-3 w-3 text-[#d4a44c]" />
            </div>

            {/* Ornate Framed Logo Tapestry */}
            <div className="relative mt-6 w-full max-w-[300px] sm:max-w-[360px]">
              {/* Soft backlit sunset halo */}
              <div
                aria-hidden="true"
                className="absolute -inset-4 rounded-[2rem] bg-gradient-to-tr from-[#8c2332]/40 via-[#d4a44c]/30 to-[#395588]/30 blur-2xl"
              />

              {/* Gilded double frame with SVG filigree corners */}
              <div className="crest-frame-glow relative overflow-hidden rounded-[26px] border border-[#d4a44c]/55 bg-[#131620] p-2">
                <CornerFiligree className="pointer-events-none absolute left-1.5 top-1.5 z-20" />
                <CornerFiligree className="pointer-events-none absolute right-1.5 top-1.5 z-20 rotate-90" />
                <CornerFiligree className="pointer-events-none absolute bottom-1.5 right-1.5 z-20 rotate-180" />
                <CornerFiligree className="pointer-events-none absolute bottom-1.5 left-1.5 z-20 -rotate-90" />

                <div className="relative aspect-square w-full overflow-hidden rounded-[20px] border border-[#d4a44c]/30">
                  <Image
                    src="/logo.jpg"
                    alt="Holy Shit Squad Royal Banner Crest"
                    fill
                    priority
                    sizes="(max-width: 640px) 300px, 360px"
                    className="object-cover"
                  />
                  {/* Painterly edge vignette so logo melts into the gold frame */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 shadow-[inset_0_0_32px_rgba(11,13,20,0.45)]"
                  />
                </div>
              </div>
            </div>

            {/* Monumental Title & Manifesto */}
            <h1 className="gold-title-gradient mt-7 font-[family-name:var(--font-display)] text-4xl font-bold leading-[1.08] tracking-tight sm:text-6xl">
              Holy Shit Squad
            </h1>

            <div className="mt-3.5 flex items-center justify-center gap-3 text-[#d4a44c]">
              <span className="h-px w-12 bg-gradient-to-r from-transparent to-[#d4a44c]/70" />
              <span className="text-xs tracking-[0.3em]">&#10022; &#10022; &#10022;</span>
              <span className="h-px w-12 bg-gradient-to-l from-transparent to-[#d4a44c]/70" />
            </div>

            <p className="mt-4 max-w-md font-serif text-[15px] italic leading-relaxed text-[#d7ccb8] sm:text-lg">
              Where chaotic legends are bound in ink, and unforgettable moments
              live forever in gilded frames.
            </p>

            {/* Primary Mobile-First Action Buttons */}
            <div className="mt-7 grid w-full max-w-md grid-cols-2 gap-3">
              <Link
                href="/books"
                className="group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-2xl border border-[#e5b864]/45 bg-gradient-to-b from-[#a3293a] to-[#7d1d2b] px-4 py-3.5 text-sm font-semibold text-[#fff9ee] shadow-lg shadow-[#8c2332]/30 transition active:scale-[0.98] sm:text-base"
              >
                <BookOpen className="h-4 w-4 shrink-0 text-[#f3cf82]" />
                <span>Shit Books</span>
              </Link>

              <Link
                href="/gallery"
                className="group inline-flex items-center justify-center gap-2 rounded-2xl border border-[#d4a44c]/45 bg-[#161a26]/90 px-4 py-3.5 text-sm font-semibold text-[#f3cf82] shadow-lg backdrop-blur-xs transition hover:border-[#f3cf82]/80 hover:bg-[#1d2232] active:scale-[0.98] sm:text-base"
              >
                <Images className="h-4 w-4 shrink-0 text-[#d4a44c]" />
                <span>Shit Gallery</span>
              </Link>
            </div>
          </div>
        </section>

        {/* ================================================================
            SECTION 2: TWO ILLUSTRATED REALM PORTALS (Books & Gallery)
           ================================================================ */}
        <section className="mx-auto max-w-5xl px-4 pb-12 sm:px-6 sm:pb-16">
          <div className="mb-5 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#d4a44c]">
              Choose Your Realm
            </p>
            <h2 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold text-[#f5ebd8] sm:text-3xl">
              Two Halls of the Squad
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {/* REALM I: SHIT BOOKS PORTAL */}
            <Link
              href="/books"
              className="group relative flex flex-col justify-between overflow-hidden rounded-[26px] border border-[#e2d3b5]/35 bg-gradient-to-br from-[#f7efe0] via-[#efe3cc] to-[#e4d2b2] p-6 text-[#241e1c] shadow-2xl transition duration-300 hover:-translate-y-1 active:scale-[0.99]"
            >
              {/* Subtle parchment corner ornament */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#8c2332]/10 blur-2xl"
              />

              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#8c2332] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#fdfbf7]">
                    <BookOpen className="h-3 w-3" />
                    Realm I
                  </span>
                  <span className="text-xs font-semibold text-[#6e645c]">
                    {books.length} {books.length === 1 ? "Book" : "Books"}
                  </span>
                </div>

                <h3 className="mt-4 font-[family-name:var(--font-display)] text-3xl font-bold text-[#241e1c]">
                  Shit Books
                </h3>
                <p className="mt-2 font-serif text-sm leading-relaxed text-[#574c44]">
                  Step into the warm candlelit library. Turn real paper pages,
                  read illustrated chapters, and leave your notes for the squad.
                </p>

                {/* Live Mini 3D Books Fan Preview */}
                <div className="mt-6 flex items-end gap-3">
                  {featuredBooks.length > 0 ? (
                    featuredBooks.slice(0, 3).map((book, idx) => (
                      <div
                        key={book.id}
                        className={`relative aspect-[2/3] w-16 overflow-hidden rounded-r-md rounded-l-[2px] border border-black/15 bg-[#d8cebc] shadow-md transition-transform duration-300 sm:w-20 ${
                          idx === 0
                            ? "-rotate-3 group-hover:-rotate-6"
                            : idx === 1
                              ? "z-10 -translate-y-1.5 group-hover:-translate-y-2.5"
                              : "rotate-3 group-hover:rotate-6"
                        }`}
                      >
                        <Image
                          src={book.cover_image_url}
                          alt={book.title}
                          fill
                          sizes="84px"
                          className="object-cover"
                        />
                      </div>
                    ))
                  ) : (
                    <div className="flex items-center gap-2 rounded-xl border border-[#d6c6a8] bg-[#fdfbf7]/75 px-3.5 py-2.5 text-xs font-serif italic text-[#6e645c]">
                      <BookOpen className="h-4 w-4 text-[#8c2332]" />
                      Fresh manuscripts awaiting the shelf
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-[#d6c6a8] pt-4 text-sm font-bold text-[#8c2332]">
                <span>Enter the Library</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>

            {/* REALM II: SHIT GALLERY PORTAL */}
            <Link
              href="/gallery"
              className="group relative flex flex-col justify-between overflow-hidden rounded-[26px] border border-[#d4a44c]/40 bg-gradient-to-br from-[#191d2b] via-[#131622] to-[#0d0f17] p-6 text-[#f5ebd8] shadow-2xl transition duration-300 hover:-translate-y-1 hover:border-[#d4a44c]/70 active:scale-[0.99]"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-[#d4a44c]/18 blur-2xl"
              />

              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d4a44c]/40 bg-[#d4a44c]/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#f3cf82]">
                    <Images className="h-3 w-3" />
                    Realm II
                  </span>
                  <span className="text-xs font-semibold text-[#a99f91]">
                    {albums.length} {albums.length === 1 ? "Album" : "Albums"}
                  </span>
                </div>

                <h3 className="mt-4 font-[family-name:var(--font-display)] text-3xl font-bold text-[#f5ebd8]">
                  Shit Gallery
                </h3>
                <p className="mt-2 font-serif text-sm leading-relaxed text-[#bdb2a1]">
                  Browse hand-picked photo and video albums straight from our
                  adventures — framed in obsidian &amp; gold.
                </p>

                {/* Live Mini Polaroid / Gallery Stack Preview */}
                <div className="mt-6 flex items-end gap-3">
                  {featuredAlbums.length > 0 ? (
                    featuredAlbums.slice(0, 3).map((album, idx) => (
                      <div
                        key={album.album_id}
                        className={`relative aspect-square w-16 overflow-hidden rounded-xl border border-[#d4a44c]/40 bg-[#1f2435] shadow-lg transition-transform duration-300 sm:w-20 ${
                          idx === 0
                            ? "-rotate-3 group-hover:-rotate-6"
                            : idx === 1
                              ? "z-10 -translate-y-1.5 group-hover:-translate-y-2.5"
                              : "rotate-3 group-hover:rotate-6"
                        }`}
                      >
                        {album.cover_photo_base_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={`${album.cover_photo_base_url}=w220-h220-c`}
                            alt={album.title}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[#d4a44c]/50">
                            <Images className="h-5 w-5" />
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="flex items-center gap-2 rounded-xl border border-[#d4a44c]/25 bg-white/5 px-3.5 py-2.5 text-xs font-serif italic text-[#b5aa99]">
                      <Images className="h-4 w-4 text-[#d4a44c]" />
                      Curated photo &amp; video exhibits
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-[#d4a44c]/20 pt-4 text-sm font-bold text-[#f3cf82]">
                <span>Explore the Gallery</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          </div>

          {/* REALM III & IV: SHIT QUOTES & SHIT MEMBERS */}
          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
            {/* SHIT QUOTES PORTAL */}
            <Link
              href="/quotes"
              className="group relative flex flex-col justify-between overflow-hidden rounded-[26px] border border-[#d4a44c]/30 bg-gradient-to-br from-[#191c28] via-[#131620] to-[#0d0f17] p-6 text-[#f5ebd8] shadow-xl transition duration-300 hover:-translate-y-1 hover:border-[#d4a44c]/65 active:scale-[0.99]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d4a44c]/35 bg-[#8c2332]/25 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#f3cf82]">
                    <Quote className="h-3 w-3" />
                    Hall of Quotes
                  </span>
                  <span className="text-xs font-semibold text-[#a99f91]">
                    {quotes.length} {quotes.length === 1 ? "Quote" : "Quotes"}
                  </span>
                </div>

                <h3 className="mt-4 font-[family-name:var(--font-display)] text-2xl font-bold text-[#f5ebd8]">
                  Shit Quotes
                </h3>

                {latestQuote ? (
                  <div className="mt-3 rounded-2xl border border-[#d4a44c]/20 bg-white/[0.03] p-4">
                    <p className="line-clamp-2 font-serif text-sm italic leading-relaxed text-[#efe5d3]">
                      &ldquo;{latestQuote.quote}&rdquo;
                    </p>
                    <p className="mt-2 text-xs font-semibold text-[#f3cf82]">
                      &mdash; {latestQuote.speaker_name}
                    </p>
                  </div>
                ) : (
                  <p className="mt-2 font-serif text-sm leading-relaxed text-[#bdb2a1]">
                    Immortalize the funniest, most chaotic things said by the
                    squad and everyone around us.
                  </p>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#d4a44c]/15 pt-4 text-sm font-bold text-[#f3cf82]">
                <span>Read &amp; Add Quotes</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>

            {/* SHIT MEMBERS PORTAL */}
            <Link
              href="/members"
              className="group relative flex flex-col justify-between overflow-hidden rounded-[26px] border border-[#d4a44c]/30 bg-gradient-to-br from-[#191c28] via-[#131620] to-[#0d0f17] p-6 text-[#f5ebd8] shadow-xl transition duration-300 hover:-translate-y-1 hover:border-[#d4a44c]/65 active:scale-[0.99]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d4a44c]/35 bg-[#d4a44c]/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#f3cf82]">
                    <Users className="h-3 w-3" />
                    The Trio
                  </span>
                  <span className="text-xs font-semibold text-[#a99f91]">
                    3 Members
                  </span>
                </div>

                <h3 className="mt-4 font-[family-name:var(--font-display)] text-2xl font-bold text-[#f5ebd8]">
                  Shit Members
                </h3>
                <p className="mt-1.5 font-serif text-sm leading-relaxed text-[#bdb2a1]">
                  Elder Shit, Middle Shit, and Younger Shitty — view squad
                  portraits and update your own profile pic.
                </p>

                <div className="mt-4 flex items-center -space-x-2.5">
                  {members.map((member) => (
                    <div
                      key={member.id}
                      className="h-12 w-12 overflow-hidden rounded-full border-2 border-[#d4a44c]/70 bg-[#141722] shadow-md transition-transform group-hover:scale-105"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={member.avatar_url}
                        alt={member.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#d4a44c]/15 pt-4 text-sm font-bold text-[#f3cf82]">
                <span>Meet the Squad</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          </div>

          {/* SHIT OF THE MONTH SPOTLIGHT BANNER */}
          <Link
            href="/shit-of-the-month"
            className="group relative mt-5 flex flex-col justify-between gap-4 overflow-hidden rounded-[26px] border border-[#f3cf82]/45 bg-gradient-to-r from-[#1e1a29] via-[#151825] to-[#1a1623] p-6 text-[#f5ebd8] shadow-2xl transition duration-300 hover:-translate-y-1 hover:border-[#f3cf82]/80 active:scale-[0.99] sm:flex-row sm:items-center"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-[#f3cf82]/15 blur-2xl"
            />

            <div className="relative z-10 flex items-center gap-4">
              {sotmWinner ? (
                <div className="relative h-16 w-16 shrink-0 rounded-full border-2 border-[#f3cf82] bg-[#141722] p-0.5 shadow-lg">
                  <div className="h-full w-full overflow-hidden rounded-full">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={sotmWinner.avatar_url}
                      alt={sotmWinner.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full border border-[#f3cf82] bg-[#171923] text-[#f3cf82]">
                    <Crown className="h-3.5 w-3.5" />
                  </span>
                </div>
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-[#f3cf82]/45 bg-[#8c2332]/25 text-[#f3cf82] shadow-inner">
                  <Crown className="h-7 w-7" />
                </div>
              )}

              <div>
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-[#d4a44c]">
                  <Crown className="h-3 w-3" />
                  Shit of the Month &middot; {sotmSummary.month_label}
                </span>
                <h3 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold text-[#f5ebd8]">
                  {sotmWinner
                    ? `Crowned: ${sotmWinner.name}`
                    : `Rock, Paper, Scissors — Round ${sotmSummary.round_number}`}
                </h3>
                <p className="mt-0.5 font-serif text-xs text-[#c5b9a6] sm:text-sm">
                  {sotmWinner
                    ? "View the winning throws and the Hall of Crowns."
                    : `${sotmSummary.submitted_count} of ${sotmSummary.contender_count} locked in — cast your secret throw!`}
                </p>
              </div>
            </div>

            <div className="relative z-10 inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-[#f3cf82]/45 bg-[#8c2332]/85 px-4 py-2 text-xs font-bold text-[#fff9ee] shadow-md sm:self-center">
              <span>{sotmWinner ? "View Crown" : "Enter Arena"}</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
            </div>
          </Link>
        </section>

        {/* ================================================================
            SECTION 3: LIVE SWIPEABLE PREVIEW STRIPS (Books & Albums)
           ================================================================ */}
        {featuredBooks.length > 0 && (
          <section className="mx-auto max-w-5xl pb-10 sm:pb-14">
            <div className="mb-4 flex items-end justify-between px-4 sm:px-6">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#d4a44c]">
                  Fresh Off the Press
                </p>
                <h2 className="mt-0.5 font-[family-name:var(--font-display)] text-xl font-bold text-[#f5ebd8] sm:text-2xl">
                  Latest Shit Books
                </h2>
              </div>
              <Link
                href="/books"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#f3cf82] hover:underline"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:px-6">
              {featuredBooks.map((book) => (
                <Link
                  key={book.id}
                  href={`/book/${book.slug}`}
                  className="group w-[132px] shrink-0 snap-start sm:w-[152px]"
                >
                  <div className="pr-1.5">
                    <div className="book-cover-3d relative aspect-[2/3] w-full overflow-hidden bg-[#26221e]">
                      <Image
                        src={book.cover_image_url}
                        alt={book.title}
                        fill
                        sizes="152px"
                        className="object-cover"
                      />
                    </div>
                  </div>
                  <p className="mt-2.5 line-clamp-2 font-[family-name:var(--font-display)] text-sm font-semibold leading-snug text-[#f5ebd8] transition-colors group-hover:text-[#f3cf82]">
                    {book.title}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {featuredAlbums.length > 0 && (
          <section className="mx-auto max-w-5xl pb-12 sm:pb-16">
            <div className="mb-4 flex items-end justify-between px-4 sm:px-6">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#d4a44c]">
                  From the Vault
                </p>
                <h2 className="mt-0.5 font-[family-name:var(--font-display)] text-xl font-bold text-[#f5ebd8] sm:text-2xl">
                  Featured Albums
                </h2>
              </div>
              <Link
                href="/gallery"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#f3cf82] hover:underline"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="no-scrollbar flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 sm:px-6">
              {featuredAlbums.map((album) => (
                <Link
                  key={album.album_id}
                  href={`/gallery/${encodeURIComponent(album.album_id)}`}
                  className="group w-[150px] shrink-0 snap-start sm:w-[172px]"
                >
                  <div className="relative aspect-square overflow-hidden rounded-2xl border border-[#d4a44c]/30 bg-[#181b26] shadow-lg transition group-hover:border-[#d4a44c]/70">
                    {album.cover_photo_base_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={`${album.cover_photo_base_url}=w420-h420-c`}
                        alt={album.title}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#6b655c]">
                        <Images className="h-7 w-7" />
                      </div>
                    )}
                    <span className="absolute bottom-2 right-2 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-[#f5ebd8] backdrop-blur-xs">
                      {album.media_items_count}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-1 font-[family-name:var(--font-display)] text-sm font-semibold text-[#f5ebd8] group-hover:text-[#f3cf82]">
                    {album.title}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* ================================================================
          ARTISTIC SQUAD SEAL FOOTER (Zero hidden admin mentions)
         ================================================================ */}
      <footer className="relative z-10 border-t border-[#d4a44c]/20 bg-[#080a0f]/90 px-4 py-8 text-center">
        <div className="mx-auto flex max-w-md flex-col items-center">
          <div className="relative h-12 w-12 overflow-hidden rounded-full border border-[#d4a44c]/60 shadow-md">
            <Image
              src="/logo.jpg"
              alt="Holy Shit Squad Seal"
              fill
              sizes="48px"
              className="object-cover"
            />
          </div>
          <p className="mt-3 font-[family-name:var(--font-display)] text-base font-bold tracking-wide text-[#f3cf82]">
            Holy Shit Squad
          </p>
          <p className="mt-1 font-serif text-xs italic text-[#968c7d]">
            Stories written in ink &middot; Memories kept in gold
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs font-semibold text-[#c5b9a6]">
            <Link href="/books" className="hover:text-[#f3cf82]">
              Shit Books
            </Link>
            <span className="text-[#d4a44c]/40">&#10022;</span>
            <Link href="/gallery" className="hover:text-[#f3cf82]">
              Shit Gallery
            </Link>
            <span className="text-[#d4a44c]/40">&#10022;</span>
            <Link href="/quotes" className="hover:text-[#f3cf82]">
              Shit Quotes
            </Link>
            <span className="text-[#d4a44c]/40">&#10022;</span>
            <Link href="/shit-of-the-month" className="hover:text-[#f3cf82]">
              Shit of the Month
            </Link>
            <span className="text-[#d4a44c]/40">&#10022;</span>
            <Link href="/members" className="hover:text-[#f3cf82]">
              Shit Members
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
