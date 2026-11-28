export type TitleType = "movie" | "tv" | "book" | "music";

export interface Episode {
  id: string;
  season_id: string;
  episode_number: number;
  title: string;
  description: string | null;
  runtime_minutes: number | null;
  video_url: string | null;
}

export interface Season {
  id: string;
  title_id: string;
  season_number: number;
  title: string | null;
  episodes: Episode[];
}

export interface Title {
  id: string;
  type: TitleType;
  title: string;
  description: string | null;
  genre: string | null;
  year: number | null;
  rating: string | null;
  runtime_minutes: number | null;
  poster_url: string | null;
  backdrop_url: string | null;
  video_url: string | null;
  pdf_url: string | null;
  audio_url: string | null;
  artist: string | null;
  author: string | null;
  featured: boolean;
  hidden: boolean;
  created_at: string;
  seasons?: Season[];
}

export interface Account {
  id: string;
  username: string;
  created_at: string;
  last_sign_in_at: string | null;
}

export interface SessionAccount {
  id: string;
  username: string;
}

export const ADMIN_USERNAME = "twiztidcybershadow";

export function isAdminUsername(username: string): boolean {
  return username.trim().toLowerCase() === ADMIN_USERNAME;
}

/** The one admin account. The first account created with this username is the admin. */
export function isAdmin(account: SessionAccount | null): boolean {
  return !!account && isAdminUsername(account.username);
}
