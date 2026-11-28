"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Account, Title, TitleType } from "@/lib/types";
import {
  deleteEpisode,
  deleteSeason,
  deleteTitle,
  exportLibrary,
  saveEpisode,
  saveSeason,
  saveTitle,
  toggleTitleFlag,
  uploadMedia,
  type TitleInput,
} from "@/lib/actions";

interface Stats {
  titles: number;
  movies: number;
  tv: number;
  books: number;
  music: number;
  seasons: number;
  episodes: number;
}

const EMPTY_FORM: TitleInput = {
  type: "movie",
  title: "",
  description: "",
  genre: "",
  year: null,
  rating: "",
  runtime_minutes: null,
  poster_url: "",
  backdrop_url: "",
  video_url: "",
  pdf_url: "",
  audio_url: "",
  artist: "",
  author: "",
  featured: false,
  hidden: false,
};

function UploadField({
  label,
  kind,
  value,
  onChange,
  accept,
}: {
  label: string;
  kind: string;
  value: string;
  onChange: (url: string) => void;
  accept: string;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setErr("");
    const fd = new FormData();
    fd.set("file", file);
    fd.set("kind", kind);
    const res = await uploadMedia(fd);
    setBusy(false);
    if (!res.ok || !res.url) {
      setErr(res.error ?? "Upload failed.");
      return;
    }
    onChange(res.url);
  }

  return (
    <div>
      <label className="mb-1 block text-sm text-[var(--muted)]">{label}</label>
      <input
        className="input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Paste a link, or upload a file below"
      />
      <label className="btn mt-2 w-full cursor-pointer">
        {busy ? "Uploading…" : `Upload file (${accept})`}
        <input
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => onFile(e.target.files?.[0])}
        />
      </label>
      {err && <p className="mt-1 text-sm text-pink-300">{err}</p>}
    </div>
  );
}

export default function AdminPanel({
  titles,
  accounts,
  stats,
}: {
  titles: Title[];
  accounts: Account[];
  stats: Stats;
}) {
  const router = useRouter();
  const [form, setForm] = useState<TitleInput>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [seasonTitleId, setSeasonTitleId] = useState<string>("");
  const [newSeasonNo, setNewSeasonNo] = useState(1);
  const [newSeasonTitle, setNewSeasonTitle] = useState("");
  const [epForms, setEpForms] = useState<
    Record<string, { title: string; episode_number: number; video_url: string; runtime_minutes: string }>
  >({});

  const set = (patch: Partial<TitleInput>) => setForm((f) => ({ ...f, ...patch }));

  function startEdit(t: Title) {
    setEditingId(t.id);
    setForm({
      id: t.id,
      type: t.type,
      title: t.title,
      description: t.description ?? "",
      genre: t.genre ?? "",
      year: t.year,
      rating: t.rating ?? "",
      runtime_minutes: t.runtime_minutes,
      poster_url: t.poster_url ?? "",
      backdrop_url: t.backdrop_url ?? "",
      video_url: t.video_url ?? "",
      pdf_url: t.pdf_url ?? "",
      audio_url: t.audio_url ?? "",
      artist: t.artist ?? "",
      author: t.author ?? "",
      featured: t.featured,
      hidden: t.hidden,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submitTitle(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const res = await saveTitle(form);
    setBusy(false);
    if (!res.ok) {
      setMsg(res.error ?? "Could not save.");
      return;
    }
    setMsg(editingId ? "Title updated." : "Title added.");
    setForm(EMPTY_FORM);
    setEditingId(null);
    router.refresh();
  }

  async function doDelete(id: string, label: string) {
    if (!confirm(`Delete "${label}"? This cannot be undone.`)) return;
    const res = await deleteTitle(id);
    setMsg(res.ok ? "Deleted." : (res.error ?? "Could not delete."));
    router.refresh();
  }

  async function doFlag(id: string, field: "featured" | "hidden") {
    await toggleTitleFlag(id, field);
    router.refresh();
  }

  async function addSeason() {
    if (!seasonTitleId) return;
    const res = await saveSeason(seasonTitleId, newSeasonNo, newSeasonTitle);
    setMsg(res.ok ? `Season ${newSeasonNo} added.` : (res.error ?? "Could not add season."));
    setNewSeasonNo((n) => n + 1);
    setNewSeasonTitle("");
    router.refresh();
  }

  function epForm(seasonId: string) {
    return (
      epForms[seasonId] ?? { title: "", episode_number: 1, video_url: "", runtime_minutes: "" }
    );
  }
  function setEpForm(
    seasonId: string,
    patch: Partial<{ title: string; episode_number: number; video_url: string; runtime_minutes: string }>,
  ) {
    setEpForms((cur) => ({ ...cur, [seasonId]: { ...epForm(seasonId), ...patch } }));
  }

  async function addEpisode(seasonId: string) {
    const f = epForm(seasonId);
    const res = await saveEpisode({
      season_id: seasonId,
      episode_number: f.episode_number,
      title: f.title,
      video_url: f.video_url,
      runtime_minutes: f.runtime_minutes ? Number(f.runtime_minutes) : null,
    });
    setMsg(res.ok ? "Episode added." : (res.error ?? "Could not add episode."));
    if (res.ok) {
      setEpForms((cur) => ({
        ...cur,
        [seasonId]: { ...f, title: "", video_url: "", episode_number: f.episode_number + 1 },
      }));
    }
    router.refresh();
  }

  async function doExport() {
    const res = await exportLibrary();
    if (!res.ok || !res.json) {
      setMsg(res.error ?? "Export failed.");
      return;
    }
    const blob = new Blob([res.json], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "ustream-library.json";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const tvTitles = titles.filter((t) => t.type === "tv");
  const selectedShow = tvTitles.find((t) => t.id === seasonTitleId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black">
          Admin Panel <span className="badge badge-purple ml-1">TwiztidCyberShadow</span>
        </h1>
        <button className="btn" onClick={doExport}>
          ⬇ Export library (JSON)
        </button>
      </div>

      <section className="grid grid-cols-3 gap-3 sm:grid-cols-7">
        {[
          ["Titles", stats.titles],
          ["Movies", stats.movies],
          ["TV Shows", stats.tv],
          ["Books", stats.books],
          ["Music", stats.music],
          ["Seasons", stats.seasons],
          ["Episodes", stats.episodes],
        ].map(([label, value]) => (
          <div key={label as string} className="card p-3 text-center">
            <p className="text-2xl font-black text-fuchsia-300">{value}</p>
            <p className="text-xs text-[var(--muted)]">{label}</p>
          </div>
        ))}
      </section>

      {msg && (
        <p className="rounded-xl border border-fuchsia-500/40 bg-fuchsia-500/10 px-4 py-2 text-sm">
          {msg}
        </p>
      )}

      <section className="card p-5">
        <h2 className="mb-4 text-lg font-bold">
          {editingId ? "Edit title" : "Add a title"}
        </h2>
        <form onSubmit={submitTitle} className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm text-[var(--muted)]">Type</label>
            <select
              className="input"
              value={form.type}
              onChange={(e) => set({ type: e.target.value as TitleType })}
            >
              <option value="movie">Movie</option>
              <option value="tv">TV Show</option>
              <option value="book">Book</option>
              <option value="music">Music</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm text-[var(--muted)]">Title *</label>
            <input
              className="input"
              value={form.title}
              onChange={(e) => set({ title: e.target.value })}
              required
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm text-[var(--muted)]">Description</label>
            <textarea
              className="input"
              rows={3}
              value={form.description}
              onChange={(e) => set({ description: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-[var(--muted)]">Genre</label>
            <input
              className="input"
              value={form.genre}
              onChange={(e) => set({ genre: e.target.value })}
              placeholder="e.g. Horror"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm text-[var(--muted)]">Year</label>
              <input
                className="input"
                type="number"
                value={form.year ?? ""}
                onChange={(e) => set({ year: e.target.value ? Number(e.target.value) : null })}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm text-[var(--muted)]">Rating (0–10)</label>
              <input
                className="input"
                value={form.rating}
                onChange={(e) => set({ rating: e.target.value })}
                placeholder="8.5"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm text-[var(--muted)]">Runtime (minutes)</label>
            <input
              className="input"
              type="number"
              value={form.runtime_minutes ?? ""}
              onChange={(e) =>
                set({ runtime_minutes: e.target.value ? Number(e.target.value) : null })
              }
            />
          </div>
          {form.type === "music" && (
            <div>
              <label className="mb-1 block text-sm text-[var(--muted)]">Artist</label>
              <input
                className="input"
                value={form.artist}
                onChange={(e) => set({ artist: e.target.value })}
              />
            </div>
          )}
          {form.type === "book" && (
            <div>
              <label className="mb-1 block text-sm text-[var(--muted)]">Author</label>
              <input
                className="input"
                value={form.author}
                onChange={(e) => set({ author: e.target.value })}
              />
            </div>
          )}
          <UploadField
            label="Poster"
            kind="posters"
            accept="image/*"
            value={form.poster_url ?? ""}
            onChange={(url) => set({ poster_url: url })}
          />
          <UploadField
            label="Backdrop"
            kind="backdrops"
            accept="image/*"
            value={form.backdrop_url ?? ""}
            onChange={(url) => set({ backdrop_url: url })}
          />
          {(form.type === "movie" || form.type === "tv") && (
            <UploadField
              label="Video (MP4 file or paste a YouTube/MP4 link)"
              kind="videos"
              accept="video/*"
              value={form.video_url ?? ""}
              onChange={(url) => set({ video_url: url })}
            />
          )}
          {form.type === "book" && (
            <UploadField
              label="PDF (upload a PDF or paste a link)"
              kind="pdfs"
              accept="application/pdf"
              value={form.pdf_url ?? ""}
              onChange={(url) => set({ pdf_url: url })}
            />
          )}
          {form.type === "music" && (
            <UploadField
              label="Audio (upload an MP3 or paste a link)"
              kind="audio"
              accept="audio/*"
              value={form.audio_url ?? ""}
              onChange={(url) => set({ audio_url: url })}
            />
          )}
          <div className="flex items-center gap-4 sm:col-span-2">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => set({ featured: e.target.checked })}
              />
              Featured on the home hero
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.hidden}
                onChange={(e) => set({ hidden: e.target.checked })}
              />
              Hidden (draft)
            </label>
          </div>
          <div className="flex gap-2 sm:col-span-2">
            <button className="btn btn-primary" disabled={busy}>
              {busy ? "Saving…" : editingId ? "Save changes" : "Add title"}
            </button>
            {editingId && (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setForm(EMPTY_FORM);
                  setEditingId(null);
                }}
              >
                Cancel edit
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="card p-5">
        <h2 className="mb-4 text-lg font-bold">Manage content ({titles.length})</h2>
        {titles.length === 0 ? (
          <p className="text-[var(--muted)]">No titles yet — add one above.</p>
        ) : (
          <div className="space-y-2">
            {titles.map((t) => (
              <div
                key={t.id}
                className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--line)] p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">
                    {t.title}{" "}
                    <span className="badge badge-purple ml-1">{t.type}</span>
                    {t.featured && <span className="badge ml-1">★ Featured</span>}
                    {t.hidden && <span className="badge ml-1">Draft</span>}
                  </p>
                  <p className="truncate text-sm text-[var(--muted)]">
                    {(t.seasons?.length ?? 0) > 0
                      ? `${t.seasons!.length} seasons · ${t.seasons!.reduce((n, s) => n + s.episodes.length, 0)} episodes`
                      : [t.genre, t.year ? String(t.year) : ""].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button className="btn px-3 py-1 text-sm" onClick={() => startEdit(t)}>
                    Edit
                  </button>
                  <button
                    className="btn px-3 py-1 text-sm"
                    onClick={() => doFlag(t.id, "featured")}
                  >
                    {t.featured ? "Unfeature" : "Feature"}
                  </button>
                  <button
                    className="btn px-3 py-1 text-sm"
                    onClick={() => doFlag(t.id, "hidden")}
                  >
                    {t.hidden ? "Publish" : "Hide"}
                  </button>
                  <button className="btn btn-danger px-3 py-1 text-sm" onClick={() => doDelete(t.id, t.title)}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card p-5">
        <h2 className="mb-4 text-lg font-bold">Seasons &amp; episodes</h2>
        {tvTitles.length === 0 ? (
          <p className="text-[var(--muted)]">
            Add a TV show first, then manage its seasons and episodes here.
          </p>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-end gap-3">
              <div className="min-w-56 flex-1">
                <label className="mb-1 block text-sm text-[var(--muted)]">TV show</label>
                <select
                  className="input"
                  value={seasonTitleId}
                  onChange={(e) => setSeasonTitleId(e.target.value)}
                >
                  <option value="">Choose a show…</option>
                  {tvTitles.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm text-[var(--muted)]">Season #</label>
                <input
                  className="input w-20"
                  type="number"
                  min={1}
                  value={newSeasonNo}
                  onChange={(e) => setNewSeasonNo(Number(e.target.value) || 1)}
                />
              </div>
              <div className="min-w-40 flex-1">
                <label className="mb-1 block text-sm text-[var(--muted)]">Season name (optional)</label>
                <input
                  className="input"
                  value={newSeasonTitle}
                  onChange={(e) => setNewSeasonTitle(e.target.value)}
                />
              </div>
              <button className="btn btn-primary" onClick={addSeason} disabled={!seasonTitleId}>
                + Add season
              </button>
            </div>
            {selectedShow?.seasons?.map((s) => (
              <div key={s.id} className="mb-4 rounded-xl border border-[var(--line)] p-4">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="font-bold">
                    Season {s.season_number}
                    {s.title ? ` — ${s.title}` : ""} ({s.episodes.length} episodes)
                  </h3>
                  <button
                    className="btn btn-danger px-3 py-1 text-sm"
                    onClick={async () => {
                      if (!confirm(`Delete Season ${s.season_number} and its episodes?`)) return;
                      await deleteSeason(s.id);
                      router.refresh();
                    }}
                  >
                    Delete season
                  </button>
                </div>
                <div className="space-y-1">
                  {s.episodes.map((ep) => (
                    <div key={ep.id} className="flex items-center gap-2 text-sm">
                      <span className="badge badge-purple">E{ep.episode_number}</span>
                      <span className="flex-1 truncate">{ep.title}</span>
                      <button
                        className="btn btn-danger px-2 py-0.5 text-xs"
                        onClick={async () => {
                          await deleteEpisode(ep.id);
                          router.refresh();
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-[80px_1fr_100px_1fr_auto]">
                  <input
                    className="input"
                    type="number"
                    min={1}
                    placeholder="Ep #"
                    value={epForm(s.id).episode_number}
                    onChange={(e) =>
                      setEpForm(s.id, { episode_number: Number(e.target.value) || 1 })
                    }
                  />
                  <input
                    className="input"
                    placeholder="Episode title"
                    value={epForm(s.id).title}
                    onChange={(e) => setEpForm(s.id, { title: e.target.value })}
                  />
                  <input
                    className="input"
                    type="number"
                    placeholder="Mins"
                    value={epForm(s.id).runtime_minutes}
                    onChange={(e) => setEpForm(s.id, { runtime_minutes: e.target.value })}
                  />
                  <input
                    className="input"
                    placeholder="Video link (MP4/YouTube)"
                    value={epForm(s.id).video_url}
                    onChange={(e) => setEpForm(s.id, { video_url: e.target.value })}
                  />
                  <button className="btn btn-primary" onClick={() => addEpisode(s.id)}>
                    + Episode
                  </button>
                </div>
              </div>
            ))}
          </>
        )}
      </section>

      <section className="card p-5">
        <h2 className="mb-4 text-lg font-bold">Accounts ({accounts.length})</h2>
        {accounts.length === 0 ? (
          <p className="text-[var(--muted)]">No accounts yet.</p>
        ) : (
          <div className="space-y-1">
            {accounts.map((a) => (
              <div key={a.id} className="flex flex-wrap gap-2 text-sm">
                <span className="font-bold">{a.username}</span>
                {a.username.toLowerCase() === "twiztidcybershadow" && (
                  <span className="badge badge-purple">Admin</span>
                )}
                <span className="text-[var(--muted)]">
                  joined {new Date(a.created_at).toLocaleDateString()}
                  {a.last_sign_in_at
                    ? ` · last signed in ${new Date(a.last_sign_in_at).toLocaleDateString()}`
                    : " · never signed in"}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
