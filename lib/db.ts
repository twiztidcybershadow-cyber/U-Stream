import { getServerClient, getServiceClient, isConnected } from "./supabase/server";
import type { Account, Episode, Season, Title } from "./types";

export interface CatalogResult {
  connected: boolean;
  titles: Title[];
}

/** Load the full public catalog: titles, seasons, and episodes. */
export async function getCatalog(): Promise<CatalogResult> {
  if (!isConnected()) return { connected: false, titles: [] };
  const db = getServerClient();
  if (!db) return { connected: false, titles: [] };

  const { data: titles, error } = await db
    .from("titles")
    .select("*")
    .order("created_at", { ascending: false });
  if (error || !titles) return { connected: true, titles: [] };

  const titleIds = titles.map((t) => t.id);
  let seasons: Season[] = [];
  if (titleIds.length > 0) {
    const { data: s } = await db
      .from("seasons")
      .select("*")
      .in("title_id", titleIds)
      .order("season_number", { ascending: true });
    const seasonRows = (s ?? []) as Array<Omit<Season, "episodes">>;
    const seasonIds = seasonRows.map((x) => x.id);
    let episodes: Episode[] = [];
    if (seasonIds.length > 0) {
      const { data: e } = await db
        .from("episodes")
        .select("*")
        .in("season_id", seasonIds)
        .order("episode_number", { ascending: true });
      episodes = (e ?? []) as Episode[];
    }
    seasons = seasonRows.map((row) => ({
      ...row,
      episodes: episodes.filter((ep) => ep.season_id === row.id),
    }));
  }

  const full: Title[] = (titles as Title[]).map((t) => ({
    ...t,
    seasons: seasons.filter((s) => s.title_id === t.id),
  }));
  return { connected: true, titles: full };
}

export async function getTitle(id: string): Promise<Title | null> {
  const { titles } = await getCatalog();
  return titles.find((t) => t.id === id) ?? null;
}

export async function getStats(): Promise<{
  titles: number;
  movies: number;
  tv: number;
  books: number;
  music: number;
  seasons: number;
  episodes: number;
}> {
  const { titles } = await getCatalog();
  const seasons = titles.reduce((n, t) => n + (t.seasons?.length ?? 0), 0);
  const episodes = titles.reduce(
    (n, t) => n + (t.seasons ?? []).reduce((m, s) => m + s.episodes.length, 0),
    0,
  );
  return {
    titles: titles.length,
    movies: titles.filter((t) => t.type === "movie").length,
    tv: titles.filter((t) => t.type === "tv").length,
    books: titles.filter((t) => t.type === "book").length,
    music: titles.filter((t) => t.type === "music").length,
    seasons,
    episodes,
  };
}

export async function getAccounts(): Promise<Account[]> {
  const db = getServiceClient();
  if (!db) return [];
  const { data } = await db
    .from("accounts")
    .select("id, username, created_at, last_sign_in_at")
    .order("created_at", { ascending: true });
  return (data ?? []) as Account[];
}
