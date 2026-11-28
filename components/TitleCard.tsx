"use client";

import Link from "next/link";
import type { Title } from "@/lib/types";
import { formatRuntime, posterGradient } from "@/lib/utils";

const TYPE_LABEL: Record<Title["type"], string> = {
  movie: "Movie",
  tv: "TV Show",
  book: "Book",
  music: "Music",
};

export default function TitleCard({
  title,
  inMyList,
  onToggleMyList,
  signedIn,
}: {
  title: Title;
  inMyList: boolean;
  onToggleMyList: (id: string) => void;
  signedIn: boolean;
}) {
  return (
    <div className="card group flex flex-col">
      <Link href={`/title/${title.id}`} className="relative block">
        {title.poster_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={title.poster_url}
            alt={title.title}
            className="aspect-[2/3] w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div
            className="flex aspect-[2/3] w-full items-end p-3"
            style={{ background: posterGradient(title.id) }}
          >
            <span className="text-lg font-black leading-tight text-white drop-shadow">
              {title.title}
            </span>
          </div>
        )}
        <span className="badge badge-purple absolute left-2 top-2">
          {TYPE_LABEL[title.type]}
        </span>
        {title.featured && <span className="badge absolute right-2 top-2">★ Featured</span>}
      </Link>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <Link href={`/title/${title.id}`} className="font-bold leading-snug hover:underline">
          {title.title}
        </Link>
        <p className="text-xs text-[var(--muted)]">
          {[title.genre, title.year ? String(title.year) : "", formatRuntime(title.runtime_minutes)]
            .filter(Boolean)
            .join(" · ")}
          {title.artist ? ` · ${title.artist}` : ""}
          {title.author ? ` · ${title.author}` : ""}
        </p>
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="text-sm font-bold text-pink-300">
            {title.rating ? `★ ${title.rating}` : ""}
          </span>
          <button
            className="btn btn-ghost px-2 py-1 text-sm"
            onClick={() => onToggleMyList(title.id)}
            title={signedIn ? "Toggle My List" : "Sign in to save to My List"}
          >
            {inMyList ? "✓ In My List" : "+ My List"}
          </button>
        </div>
      </div>
    </div>
  );
}
