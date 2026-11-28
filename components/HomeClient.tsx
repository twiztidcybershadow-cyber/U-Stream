"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import type { Title } from "@/lib/types";
import TitleCard from "./TitleCard";
import { getMyListIds, toggleMyList } from "@/lib/actions";
import { playTracks } from "@/lib/player";

const LOCAL_LIST_KEY = "ustream-mylist";

type Tab = "all" | "movies" | "tv" | "books" | "music" | "mylist";

export default function HomeClient({
  titles,
  connected,
  signedIn,
}: {
  titles: Title[];
  connected: boolean;
  signedIn: boolean;
}) {
  const searchParams = useSearchParams();
  const tab = (searchParams.get("tab") ?? "all") as Tab;
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("All");
  const [sort, setSort] = useState<"newest" | "az" | "year" | "rating">("newest");
  const [serverList, setServerList] = useState<string[]>([]);
  const [localList, setLocalList] = useState<string[]>([]);

  useEffect(() => {
    if (signedIn) {
      getMyListIds().then(setServerList).catch(() => {});
    } else {
      try {
        setLocalList(JSON.parse(localStorage.getItem(LOCAL_LIST_KEY) ?? "[]"));
      } catch {
        setLocalList([]);
      }
    }
  }, [signedIn]);

  const myListIds = signedIn ? serverList : localList;
  const inMyList = (id: string) => myListIds.includes(id);

  async function handleToggleMyList(id: string) {
    if (signedIn) {
      const res = await toggleMyList(id);
      if (res.ok) {
        setServerList((cur) =>
          cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id],
        );
      }
      return;
    }
    // Signed-out visitors get a shared local list in this browser.
    const next = localList.includes(id)
      ? localList.filter((x) => x !== id)
      : [...localList, id];
    setLocalList(next);
    localStorage.setItem(LOCAL_LIST_KEY, JSON.stringify(next));
  }

  const genres = useMemo(() => {
    const set = new Set<string>();
    titles.forEach((t) => t.genre && set.add(t.genre));
    return ["All", ...[...set].sort()];
  }, [titles]);

  const visible = useMemo(() => {
    let list = titles.filter((t) => !t.hidden);
    if (tab === "movies") list = list.filter((t) => t.type === "movie");
    if (tab === "tv") list = list.filter((t) => t.type === "tv");
    if (tab === "books") list = list.filter((t) => t.type === "book");
    if (tab === "music") list = list.filter((t) => t.type === "music");
    if (tab === "mylist") list = list.filter((t) => inMyList(t.id));
    if (genre !== "All") list = list.filter((t) => t.genre === genre);
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          (t.description ?? "").toLowerCase().includes(q) ||
          (t.artist ?? "").toLowerCase().includes(q) ||
          (t.author ?? "").toLowerCase().includes(q),
      );
    }
    const sorted = [...list];
    if (sort === "az") sorted.sort((a, b) => a.title.localeCompare(b.title));
    else if (sort === "year")
      sorted.sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
    else if (sort === "rating")
      sorted.sort(
        (a, b) => parseFloat(b.rating ?? "0") - parseFloat(a.rating ?? "0"),
      );
    else sorted.sort((a, b) => b.created_at.localeCompare(a.created_at));
    return sorted;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [titles, tab, genre, query, sort, myListIds]);

  const featured =
    titles.find((t) => t.featured && !t.hidden) ??
    titles.find((t) => !t.hidden);
  const musicTracks = titles
    .filter((t) => t.type === "music" && t.audio_url && !t.hidden)
    .map((t) => ({
      id: t.id,
      title: t.title,
      artist: t.artist,
      audio_url: t.audio_url as string,
      poster_url: t.poster_url,
    }));

  const tabLabel: Record<Tab, string> = {
    all: "All",
    movies: "Movies",
    tv: "TV Shows",
    books: "Books",
    music: "Music",
    mylist: "My List",
  };

  return (
    <div className="space-y-6">
      {featured && (
        <section className="card relative overflow-hidden">
          {featured.backdrop_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={featured.backdrop_url}
              alt=""
              className="h-64 w-full object-cover sm:h-80"
            />
          ) : (
            <div className="h-64 w-full bg-gradient-to-br from-purple-700 via-fuchsia-600 to-pink-500 sm:h-80" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
          <div className="absolute bottom-0 left-0 max-w-2xl p-5 sm:p-8">
            <span className="badge mb-2">★ Featured</span>
            <h1 className="text-3xl font-black text-white sm:text-5xl">
              {featured.title}
            </h1>
            <p className="mt-2 line-clamp-2 text-sm text-white/80 sm:text-base">
              {featured.description}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href={`/title/${featured.id}`} className="btn btn-primary">
                {featured.type === "book"
                  ? "📖 Read"
                  : featured.type === "music"
                    ? "▶ Play"
                    : "▶ Watch"}
              </Link>
              <button
                className="btn"
                onClick={() => handleToggleMyList(featured.id)}
              >
                {inMyList(featured.id) ? "✓ In My List" : "+ My List"}
              </button>
            </div>
          </div>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            className="input max-w-xs"
            placeholder="Search titles, artists, authors…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            className="input w-auto"
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
          >
            {genres.map((g) => (
              <option key={g} value={g}>
                {g === "All" ? "All genres" : g}
              </option>
            ))}
          </select>
          <select
            className="input w-auto"
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
          >
            <option value="newest">Newest first</option>
            <option value="az">A–Z</option>
            <option value="year">Year</option>
            <option value="rating">Top rated</option>
          </select>
          {musicTracks.length > 0 && (
            <button
              className="btn btn-primary"
              onClick={() => playTracks(musicTracks, 0)}
            >
              ▶ Play all music
            </button>
          )}
        </div>
        <h2 className="text-xl font-bold">
          {tabLabel[tab]}{" "}
          <span className="text-sm font-normal text-[var(--muted)]">
            ({visible.length})
          </span>
        </h2>
      </section>

      {!connected ? (
        <div className="card p-8 text-center">
          <p className="text-lg font-bold">Library is empty</p>
          <p className="mt-2 text-[var(--muted)]">
            The database is not connected yet. Once Supabase is set up, the
            library the admin manages will show up here for every visitor.
          </p>
        </div>
      ) : visible.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="text-lg font-bold">Nothing here yet</p>
          <p className="mt-2 text-[var(--muted)]">
            {tab === "mylist"
              ? "Your My List is empty. Add titles with the + My List button."
              : "No titles match. The admin can add content from the Admin Panel."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {visible.map((t) => (
            <TitleCard
              key={t.id}
              title={t}
              inMyList={inMyList(t.id)}
              onToggleMyList={handleToggleMyList}
              signedIn={signedIn}
            />
          ))}
        </div>
      )}
    </div>
  );
}
