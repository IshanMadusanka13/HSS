import type { Metadata } from "next";
import Link from "next/link";
import { Images } from "lucide-react";
import { SiteNav } from "@/components/layout/SiteNav";
import { getVisibleGalleryAlbumsLive } from "@/lib/google-photos";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shit Gallery",
  description: "Curated photo and video albums from Holy Shit Squad.",
};

export default async function ShitGalleryPage() {
  const { albums } = await getVisibleGalleryAlbumsLive();

  return (
    <div className="flex min-h-dvh flex-col bg-[#0e1017] pb-20 text-[#f5ebd8] md:pb-0">
      <SiteNav variant="dark" />

      <main className="relative mx-auto w-full max-w-6xl flex-1 px-4 pb-14 pt-6 sm:px-6 sm:pt-8">
        {/* Ambient golden-hour glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(ellipse_at_top,rgba(212,164,76,0.13),transparent_70%)]"
        />

        <div className="relative mb-6 flex items-end justify-between border-b border-[#d4a44c]/20 pb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#d4a44c]">
              Visual Chronicles
            </p>
            <h1 className="mt-0.5 font-[family-name:var(--font-display)] text-2xl font-bold text-[#f5ebd8] sm:text-3xl">
              Shit Gallery
            </h1>
          </div>
          {albums.length > 0 && (
            <span className="rounded-full border border-[#d4a44c]/30 bg-white/5 px-3 py-1 text-xs font-medium text-[#d5cab8]">
              {albums.length} {albums.length === 1 ? "Album" : "Albums"}
            </span>
          )}
        </div>

        {albums.length === 0 ? (
          <div className="relative mx-auto my-14 max-w-sm rounded-2xl border border-[#d4a44c]/20 bg-[#151822] px-6 py-12 text-center shadow-lg">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#d4a44c]/30 bg-[#8c2332]/20 text-[#f3cf82]">
              <Images className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-[family-name:var(--font-display)] text-xl font-semibold text-[#f5ebd8]">
              Gallery is being curated
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#a99f91]">
              Photo and video albums will appear here as soon as they are opened
              for viewing.
            </p>
          </div>
        ) : (
          <div className="relative grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
            {albums.map((album) => (
              <Link
                key={album.album_id}
                href={`/gallery/${encodeURIComponent(album.album_id)}`}
                className="group flex flex-col focus:outline-none"
              >
                {/* Layered museum-frame album stack */}
                <div className="relative pt-1.5">
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-2.5 top-0 h-3 rounded-t-xl border border-[#d4a44c]/20 bg-[#1e2230] transition-transform duration-300 group-hover:-translate-y-0.5"
                  />
                  <div className="relative aspect-square overflow-hidden rounded-2xl border border-[#d4a44c]/25 bg-[#181b26] shadow-lg transition-all duration-300 group-hover:border-[#d4a44c]/60 group-hover:shadow-[#d4a44c]/10 group-active:scale-[0.98]">
                    {album.cover_photo_base_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={`${album.cover_photo_base_url}=w700-h700-c`}
                        alt={album.title}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#6b655c]">
                        <Images className="h-10 w-10" />
                      </div>
                    )}

                    {/* Subtle gradient vignette & item count pill */}
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/75 to-transparent" />
                    <span className="absolute bottom-2.5 right-2.5 rounded-full border border-white/15 bg-black/60 px-2.5 py-0.5 text-[11px] font-medium text-[#f5ebd8] backdrop-blur-xs">
                      {album.media_items_count}{" "}
                      {album.media_items_count === 1 ? "item" : "items"}
                    </span>
                  </div>
                </div>

                <h2 className="mt-3 line-clamp-2 font-[family-name:var(--font-display)] text-[15px] font-semibold leading-snug text-[#f5ebd8] transition-colors group-hover:text-[#f3cf82] sm:text-base">
                  {album.title}
                </h2>
              </Link>
            ))}
          </div>
        )}
      </main>

      <footer className="border-t border-[#d4a44c]/15 bg-[#0b0d13] py-5 text-center">
        <p className="font-[family-name:var(--font-display)] text-xs tracking-wide text-[#8c8275]">
          Holy Shit Squad &middot; Shit Gallery
        </p>
      </footer>
    </div>
  );
}
