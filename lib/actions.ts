"use server";

import { revalidatePath } from "next/cache";
import { getServiceClient, isConnected } from "./supabase/server";
import {
  createSession,
  destroySession,
  getCurrentAccount,
  hashPassword,
  requireAdmin,
  verifyPassword,
} from "./auth";
import { getCatalog } from "./db";
import type { TitleType } from "./types";

export interface ActionResult {
  ok: boolean;
  error?: string;
  id?: string;
  url?: string;
  count?: number;
}

function notConnected(): ActionResult {
  return { ok: false, error: "Database not connected. Set the Supabase env vars first." };
}

/* ------------------------------------------------------------------ */
/* Auth: manual sign-in only (no Google / OAuth)                       */
/* ------------------------------------------------------------------ */

export async function signUp(
  username: string,
  password: string,
): Promise<ActionResult> {
  if (!isConnected()) return notConnected();
  const name = username.trim();
  if (name.length < 3 || name.length > 32)
    return { ok: false, error: "Username must be 3–32 characters." };
  if (!/^[A-Za-z0-9._-]+$/.test(name))
    return { ok: false, error: "Username may only use letters, numbers, . _ -" };
  if (password.length < 6)
    return { ok: false, error: "Password must be at least 6 characters." };
  const db = getServiceClient();
  if (!db) return notConnected();

  const { data: existing } = await db
    .from("accounts")
    .select("id")
    .ilike("username", name)
    .maybeSingle();
  if (existing) return { ok: false, error: "That username is already taken." };

  const passwordHash = await hashPassword(password);
  const { data, error } = await db
    .from("accounts")
    .insert({ username: name, password_hash: passwordHash })
    .select("id")
    .single();
  if (error || !data) return { ok: false, error: error?.message ?? "Could not create account." };
  await createSession(data.id);
  revalidatePath("/");
  return { ok: true, id: data.id };
}

export async function signIn(
  username: string,
  password: string,
): Promise<ActionResult> {
  if (!isConnected()) return notConnected();
  const db = getServiceClient();
  if (!db) return notConnected();
  const { data: account } = await db
    .from("accounts")
    .select("id, username, password_hash")
    .ilike("username", username.trim())
    .maybeSingle();
  if (!account) return { ok: false, error: "Username or password is wrong." };
  const good = await verifyPassword(password, account.password_hash);
  if (!good) return { ok: false, error: "Username or password is wrong." };
  await db
    .from("accounts")
    .update({ last_sign_in_at: new Date().toISOString() })
    .eq("id", account.id);
  await createSession(account.id);
  revalidatePath("/");
  return { ok: true, id: account.id };
}

export async function signOut(): Promise<ActionResult> {
  await destroySession();
  revalidatePath("/");
  return { ok: true };
}

export async function getSessionState(): Promise<{
  connected: boolean;
  account: { id: string; username: string } | null;
  isAdmin: boolean;
}> {
  const account = await getCurrentAccount();
  return {
    connected: isConnected(),
    account,
    isAdmin: !!account && account.username.toLowerCase() === "twiztidcybershadow",
  };
}

/* ------------------------------------------------------------------ */
/* My List (personal per account; signed-out list is local only)       */
/* ------------------------------------------------------------------ */

export async function getMyListIds(): Promise<string[]> {
  const account = await getCurrentAccount();
  if (!account) return [];
  const db = getServiceClient();
  if (!db) return [];
  const { data } = await db
    .from("my_list")
    .select("title_id")
    .eq("account_id", account.id);
  return (data ?? []).map((r) => r.title_id as string);
}

export async function toggleMyList(titleId: string): Promise<ActionResult> {
  const account = await getCurrentAccount();
  if (!account) return { ok: false, error: "Sign in to save to My List." };
  const db = getServiceClient();
  if (!db) return notConnected();
  const { data: existing } = await db
    .from("my_list")
    .select("id")
    .eq("account_id", account.id)
    .eq("title_id", titleId)
    .maybeSingle();
  if (existing) {
    await db.from("my_list").delete().eq("id", existing.id);
    return { ok: true };
  }
  const { error } = await db
    .from("my_list")
    .insert({ account_id: account.id, title_id: titleId });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Admin: only the TwiztidCyberShadow account                           */
/* ------------------------------------------------------------------ */

export interface TitleInput {
  id?: string;
  type: TitleType;
  title: string;
  description?: string;
  genre?: string;
  year?: number | null;
  rating?: string;
  runtime_minutes?: number | null;
  poster_url?: string;
  backdrop_url?: string;
  video_url?: string;
  pdf_url?: string;
  audio_url?: string;
  artist?: string;
  author?: string;
  featured?: boolean;
  hidden?: boolean;
}

export async function saveTitle(input: TitleInput): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Only the admin can do that." };
  const db = getServiceClient();
  if (!db) return notConnected();
  if (!input.title.trim()) return { ok: false, error: "Title is required." };

  const row = {
    type: input.type,
    title: input.title.trim(),
    description: input.description?.trim() || null,
    genre: input.genre?.trim() || null,
    year: input.year || null,
    rating: input.rating?.trim() || null,
    runtime_minutes: input.runtime_minutes || null,
    poster_url: input.poster_url?.trim() || null,
    backdrop_url: input.backdrop_url?.trim() || null,
    video_url: input.video_url?.trim() || null,
    pdf_url: input.pdf_url?.trim() || null,
    audio_url: input.audio_url?.trim() || null,
    artist: input.artist?.trim() || null,
    author: input.author?.trim() || null,
    featured: !!input.featured,
    hidden: !!input.hidden,
  };

  if (input.id) {
    const { error } = await db.from("titles").update(row).eq("id", input.id);
    if (error) return { ok: false, error: error.message };
    revalidatePath("/");
    return { ok: true, id: input.id };
  }
  const { data, error } = await db.from("titles").insert(row).select("id").single();
  if (error || !data) return { ok: false, error: error?.message ?? "Could not save." };
  revalidatePath("/");
  return { ok: true, id: data.id };
}

export async function deleteTitle(id: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Only the admin can do that." };
  const db = getServiceClient();
  if (!db) return notConnected();
  const { error } = await db.from("titles").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/");
  return { ok: true };
}

export async function toggleTitleFlag(
  id: string,
  field: "featured" | "hidden",
): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Only the admin can do that." };
  const db = getServiceClient();
  if (!db) return notConnected();
  const { data } = await db
    .from("titles")
    .select("featured, hidden")
    .eq("id", id)
    .single();
  if (!data) return { ok: false, error: "Title not found." };
  const current = (data as { featured: boolean; hidden: boolean })[field];
  const { error } = await db
    .from("titles")
    .update({ [field]: !current })
    .eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/");
  return { ok: true };
}

export async function saveSeason(
  titleId: string,
  seasonNumber: number,
  seasonTitle?: string,
  seasonId?: string,
): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Only the admin can do that." };
  const db = getServiceClient();
  if (!db) return notConnected();
  const row = {
    title_id: titleId,
    season_number: seasonNumber,
    title: seasonTitle?.trim() || null,
  };
  if (seasonId) {
    const { error } = await db.from("seasons").update(row).eq("id", seasonId);
    if (error) return { ok: false, error: error.message };
    revalidatePath("/");
    return { ok: true, id: seasonId };
  }
  const { data, error } = await db.from("seasons").insert(row).select("id").single();
  if (error || !data) return { ok: false, error: error?.message ?? "Could not save season." };
  revalidatePath("/");
  return { ok: true, id: data.id };
}

export async function deleteSeason(id: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Only the admin can do that." };
  const db = getServiceClient();
  if (!db) return notConnected();
  const { error } = await db.from("seasons").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/");
  return { ok: true };
}

export interface EpisodeInput {
  id?: string;
  season_id: string;
  episode_number: number;
  title: string;
  description?: string;
  runtime_minutes?: number | null;
  video_url?: string;
}

export async function saveEpisode(input: EpisodeInput): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Only the admin can do that." };
  const db = getServiceClient();
  if (!db) return notConnected();
  if (!input.title.trim()) return { ok: false, error: "Episode title is required." };
  const row = {
    season_id: input.season_id,
    episode_number: input.episode_number,
    title: input.title.trim(),
    description: input.description?.trim() || null,
    runtime_minutes: input.runtime_minutes || null,
    video_url: input.video_url?.trim() || null,
  };
  if (input.id) {
    const { error } = await db.from("episodes").update(row).eq("id", input.id);
    if (error) return { ok: false, error: error.message };
    revalidatePath("/");
    return { ok: true, id: input.id };
  }
  const { data, error } = await db.from("episodes").insert(row).select("id").single();
  if (error || !data) return { ok: false, error: error?.message ?? "Could not save episode." };
  revalidatePath("/");
  return { ok: true, id: data.id };
}

export async function deleteEpisode(id: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Only the admin can do that." };
  const db = getServiceClient();
  if (!db) return notConnected();
  const { error } = await db.from("episodes").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/");
  return { ok: true };
}

/** Upload a file to the "media" Supabase Storage bucket. Returns a public URL. */
export async function uploadMedia(formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Only the admin can do that." };
  const db = getServiceClient();
  if (!db)
    return {
      ok: false,
      error: "Uploads need the SUPABASE_SERVICE_ROLE_KEY env var set.",
    };
  const file = formData.get("file") as File | null;
  const kind = (formData.get("kind") as string) || "files";
  if (!file || file.size === 0) return { ok: false, error: "No file chosen." };
  if (file.size > 200 * 1024 * 1024)
    return { ok: false, error: "File is over the 200 MB limit." };

  const safe = file.name.replace(/[^A-Za-z0-9._-]+/g, "_");
  const path = `${kind}/${Date.now()}-${safe}`;
  const { error } = await db.storage.from("media").upload(path, file, {
    contentType: file.type || undefined,
    upsert: false,
  });
  if (error) return { ok: false, error: error.message };
  const { data } = db.storage.from("media").getPublicUrl(path);
  revalidatePath("/");
  return { ok: true, url: data.publicUrl };
}

/** Export the whole library as JSON (admin only). */
export async function exportLibrary(): Promise<{
  ok: boolean;
  error?: string;
  json?: string;
}> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Only the admin can do that." };
  const { titles } = await getCatalog();
  return {
    ok: true,
    json: JSON.stringify(
      { app: "ustream", exportedAt: new Date().toISOString(), titles },
      null,
      2,
    ),
  };
}
