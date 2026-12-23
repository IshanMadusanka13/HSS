import Image from "next/image";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { SiteNav } from "@/components/layout/SiteNav";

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

function OrnateDivider() {
  return (
    <div
      aria-hidden="true"
      className="my-4 flex items-center justify-center gap-3 text-[#d4a44c]"
    >
      <span className="h-px w-16 bg-gradient-to-r from-transparent to-[#d4a44c]/60 sm:w-24" />
      <span className="text-[11px] tracking-[0.35em] opacity-85">&#10022;</span>
      <span className="h-px w-16 bg-gradient-to-l from-transparent to-[#d4a44c]/60 sm:w-24" />
    </div>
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

const SQUAD_COMMANDMENTS = [
  {
    numeral: "I",
    title: "Never Snitch to the Parents",
    text: "What unfolds among the three stays among the three; secrets shall never reach Mom or Dad.",
  },
  {
    numeral: "II",
    title: "Nothing Is Off the Record",
    text: "Anything foolish, dramatic, or legendary spoken aloud belongs to the Squad forever.",
  },
  {
    numeral: "III",
    title: "Respect the Birth Order (Until You Don't)",
    text: "The eldest claims wisdom, the youngest gets away with murder, and the middle survives purely on chaos.",
  },
  {
    numeral: "IV",
    title: "Defend the Banner",
    text: "Inside the Squad, roasts are merciless; outside the Squad, the ranks stand united.",
  },
  {
    numeral: "V",
    title: "Respect the Crown",
    text: "Whoever claims victory in Rock, Paper, Scissors rules the month—no rematches, no tears.",
  },
  {
    numeral: "VI",
    title: "Sign Peace Treaties in Food",
    text: "No sibling argument is allowed to outlive a good meal; all grudges are settled with snacks or treats.",
  },
  {
    numeral: "VII",
    title: "Laugh First, Panic Second",
    text: "Take nothing too seriously, embrace the absurdity, and document everything along the way.",
  },
  {
    numeral: "VIII",
    title: "Fight Like Rivals, Love Like Blood",
    text: "Argue over the most pointless things imaginable, then act five minutes later like nothing ever happened.",
  },
  {
    numeral: "IX",
    title: "Show Up When It Counts",
    text: "No matter the distance or the busy days, drop everything without question the moment one of us truly needs the other two.",
  },
  {
    numeral: "X",
    title: "Endure Through Every Era",
    text: "Seasons change and years roll on, yet the Holy Shit Squad remains unbroken and eternal.",
  },
] as const;

export default function HomePage() {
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
            SECTION 1: ILLUMINATED HERALDIC HERO
           ================================================================ */}
        <section className="relative mx-auto max-w-5xl px-4 pb-10 pt-7 sm:px-6 sm:pb-14 sm:pt-12">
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
              <span className="text-xs tracking-[0.3em]">
                &#10022; &#10022; &#10022;
              </span>
              <span className="h-px w-12 bg-gradient-to-l from-transparent to-[#d4a44c]/70" />
            </div>

            <p className="mt-4 max-w-md font-serif text-[15px] italic leading-relaxed text-[#d7ccb8] sm:text-lg">
              Where chaotic legends are bound in ink, and unforgettable moments
              live forever in gilded frames.
            </p>
          </div>
        </section>

        {/* ================================================================
            SECTION 2: THE FOUNDING CHRONICLE
           ================================================================ */}
        <section className="mx-auto max-w-3xl px-4 pb-14 pt-2 sm:px-6 sm:pb-20">
          <OrnateDivider />

          <div className="relative mt-8 overflow-hidden rounded-[26px] border border-[#d4a44c]/25 bg-gradient-to-b from-[#151824]/80 via-[#10131d]/85 to-[#0d0f17]/90 px-6 py-8 shadow-2xl sm:px-10 sm:py-11">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#f3cf82]/60 to-transparent"
            />

            <div className="text-center">
              <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#d4a44c]">
                Est. in Chaos
              </p>
              <h2 className="mt-1.5 font-[family-name:var(--font-display)] text-2xl font-bold text-[#f5ebd8] sm:text-3xl">
                The Founding Chronicle
              </h2>
            </div>

            <p className="mt-6 font-serif text-[15px] leading-[1.9] text-[#dcd2c0] sm:text-[17px] sm:leading-[1.95]">
              <span className="gold-title-gradient float-left mr-3 mt-1 font-[family-name:var(--font-display)] text-5xl font-bold leading-[0.82] sm:text-6xl">
                L
              </span>
              ong before these halls were built, three chaotic forces were drawn
              together by fate, forging an alliance no rulebook could ever
              contain. Bound not by discipline, but by laughter, stubbornness,
              and gloriously questionable decisions, they turned ordinary days
              into legends too wild to fade. Through reckless mischief,
              late-night schemes, and flashes of unexpected brilliance, a name
              was born—loud, unfiltered, and unmistakably theirs. Thus rose the
              Holy Shit Squad: a sovereign order sworn to preserve every
              chapter, every frame, and every reckless word spoken beneath its
              banner. Empires crumble and eras pass, yet the Squad
              endures—unapologetic, unbroken, and forever gilded in gold.
            </p>
          </div>
        </section>

        {/* ================================================================
            SECTION 3: THE TEN SQUAD COMMANDMENTS
           ================================================================ */}
        <section className="mx-auto max-w-5xl px-4 pb-16 sm:px-6 sm:pb-20">
          <div className="relative overflow-hidden rounded-[28px] border border-[#d4a44c]/40 bg-gradient-to-b from-[#161a27]/95 via-[#11141f]/95 to-[#0d0f17]/95 p-6 shadow-2xl sm:p-10">
            {/* Corner filigree matching the royal crest */}
            <CornerFiligree className="pointer-events-none absolute left-2.5 top-2.5 opacity-80" />
            <CornerFiligree className="pointer-events-none absolute right-2.5 top-2.5 rotate-90 opacity-80" />
            <CornerFiligree className="pointer-events-none absolute bottom-2.5 right-2.5 rotate-180 opacity-80" />
            <CornerFiligree className="pointer-events-none absolute bottom-2.5 left-2.5 -rotate-90 opacity-80" />

            {/* Soft golden halo behind tablet header */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-[radial-gradient(ellipse_at_top,rgba(212,164,76,0.14),transparent_70%)]"
            />

            <div className="relative z-10 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#d4a44c]">
                The Sacred Laws
              </p>
              <h2 className="gold-title-gradient mt-1.5 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight sm:text-4xl">
                The Squad Commandments
              </h2>
              <p className="mt-2 font-serif text-xs italic text-[#b5aa98] sm:text-sm">
                Ten unbreakable laws carved in gold and upheld in chaos.
              </p>
            </div>

            <ol className="relative z-10 mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
              {SQUAD_COMMANDMENTS.map((law) => (
                <li
                  key={law.numeral}
                  className="flex items-start gap-4 rounded-2xl border border-[#d4a44c]/20 bg-[#0b0d14]/75 p-4 shadow-inner sm:p-5"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#d4a44c]/45 bg-gradient-to-b from-[#8c2332]/35 to-[#181b26] font-[family-name:var(--font-display)] text-sm font-bold tracking-wider text-[#f3cf82] shadow-sm">
                    {law.numeral}
                  </span>

                  <div className="min-w-0">
                    <h3 className="font-[family-name:var(--font-display)] text-base font-bold leading-snug text-[#f5ebd8] sm:text-[17px]">
                      {law.title}
                    </h3>
                    <p className="mt-1.5 font-serif text-sm leading-relaxed text-[#bdb2a1]">
                      {law.text}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ================================================================
            SECTION 4: THE ROYAL DECREE (WAX-SEAL CLOSING PLAQUE)
           ================================================================ */}
        <section className="mx-auto max-w-3xl px-4 pb-16 pt-4 sm:px-6 sm:pb-24">
          <div className="relative">
            {/* Embossed Crimson Wax Seal overlapping top edge */}
            <div className="relative z-20 -mb-7 flex justify-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#f3cf82]/80 bg-gradient-to-b from-[#a8293b] to-[#6f1623] font-[family-name:var(--font-display)] text-xs font-bold tracking-[0.14em] text-[#fff6e3] shadow-[0_8px_24px_rgba(140,35,50,0.65)] ring-4 ring-[#0b0d14]">
                HSS
              </div>
            </div>

            <div className="relative overflow-hidden rounded-[26px] border border-[#8c2332]/65 bg-gradient-to-b from-[#1a131b]/95 via-[#13141f]/95 to-[#0e1017]/95 px-6 pb-9 pt-12 text-center shadow-2xl sm:px-11 sm:pb-11 sm:pt-14">
              {/* Inner hairline border */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-2.5 rounded-[18px] border border-[#d4a44c]/25"
              />

              <p className="relative z-10 text-[10px] font-semibold uppercase tracking-[0.3em] text-[#d4a44c]">
                By Order of the Squad
              </p>
              <h2 className="relative z-10 mt-1.5 font-[family-name:var(--font-display)] text-2xl font-bold text-[#f5ebd8] sm:text-3xl">
                The Royal Decree
              </h2>

              <blockquote className="relative z-10 mx-auto mt-5 max-w-xl font-serif text-[15px] italic leading-[1.85] text-[#dfd5c3] sm:text-base">
                &ldquo;Let it be known to all who cross this threshold: every
                story bound within these walls, every memory framed in gold, and
                every reckless word preserved herein forms the eternal legacy of
                the Holy Shit Squad. Enter with humor, leave your dignity at the
                gate, and remember—what is sealed in this chronicle stays in
                this chronicle.&rdquo;
              </blockquote>

              <div className="relative z-10 mx-auto mt-6 h-px w-24 bg-gradient-to-r from-transparent via-[#d4a44c]/60 to-transparent" />

              <p className="relative z-10 mt-4 font-[family-name:var(--font-display)] text-xs font-semibold tracking-[0.18em] uppercase text-[#f3cf82]">
                Sealed by the Founding Three &middot; Holy Shit Squad
              </p>
            </div>
          </div>
        </section>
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
