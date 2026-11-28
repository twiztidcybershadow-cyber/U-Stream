"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import type { Title } from "@/lib/types";
import { formatRuntime, posterGradient } from "@/lib/utils";
import { playTracks } from "@/lib/player";
import VideoPlayer from "./VideoPlayer";

const PdfReader = dynamic(() => import("./PdfReader"), { ssr: false });

export default function TitleDetail({
  title,
  allMusic,
  inMyList,
  onToggleMyList,
  signedIn,
}: {
  title: Title;
  allMusic: Title[];
  inMyList: boolean;
  onToggleMyList: (id: string) => void;
  signedIn: boolean;
}) {
  const seasons = title.seasons ?? [];
  const [seasonIdx, setSeasonIdx] = useState(0);
  const [video, setVideo] = useState<{ url: string; label: string } | null>(null);
  const [reading, setReading] = useState(false);

  const activeSeason = seasons[seasonIdx];

  function playMusic() {
    const tracks = allMusic
      .filter((t) => t.audio_url)
      .map((t) => ({
        id: t.id,
        title: t.title,
        artist: t.artist,
        audio_url: t.audio_url as string,
        poster_url: t.poster_url,
      }));
    const idx = tracks.findIndex((t) => t.id === title.id);
    playTracks(tracks, Math.max(0, idx));
  }

  return (
    <div className="space-y-6">
      <section className="card relative overflow-hidden">
        {title.backdrop_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={title.backdrop_url} alt="" className="h-56 w-full object-cover sm:h-72" />
        ) : (
          <div
            className="h-56 w-full sm:h-72"
            style={{ background: posterGradient(title.id) }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
        <div className="absolute bottom-0 left-0 flex gap-4 p-5 sm:p-8">
          {title.poster_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={title.poster_url}
              alt={title.title}
              className="hidden w-32 rounded-xl border border-white/20 object-cover shadow-xl sm:block"
            />
          ) : null}
          <div>
            <h1 className="text-3xl font-black text-white sm:text-4xl">{title.title}</h1>
            <p className="mt-1 text-sm text-white/75">
              {[title.type === "tv" ? "TV Show" : title.type === "movie" ? "Movie" : title.type === "book" ? "Book" : "Music",
                title.genre,
                title.year ? String(title.year) : "",
                formatRuntime(title.runtime_minutes),
                title.rating ? `★ ${title.rating}` : "",
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {title.artist && <p className="text-sm text-white/75">Artist: {title.artist}</p>}
            {title.author && <p className="text-sm text-white/75">Author: {title.author}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {title.type === "book" && title.pdf_url && (
                <button className="btn btn-primary" onClick={() => setReading(true)}>
                  📖 Read book
                </button>
              )}
              {title.type === "music" && title.audio_url && (
                <button className="btn btn-primary" onClick={playMusic}>
                  ▶ Play
                </button>
              )}
              {title.video_url && title.type !== "book" && title.type !== "music" && (
                <button
                  className="btn btn-primary"
                  onClick={() => setVideo({ url: title.video_url as string, label: title.title })}
                >
                  ▶ Watch
                </button>
              )}
              <button className="btn" onClick={() => onToggleMyList(title.id)}>
                {inMyList ? "✓ In My List" : "+ My List"}
              </button>
            </div>
          </div>
        </div>
      </section>

      {title.description && (
        <p className="max-w-3xl leading-relaxed text-[var(--muted)]">{title.description}</p>
      )}

      {title.type === "tv" && (
        <section>
          <h2 className="mb-3 text-xl font-bold">Episodes</h2>
          {seasons.length === 0 ? (
            <p className="text-[var(--muted)]">No seasons yet — the admin can add them.</p>
          ) : (
            <>
              <div className="mb-4 flex flex-wrap gap-2">
                {seasons.map((s, i) => (
                  <button
                    key={s.id}
                    className={`chip ${i === seasonIdx ? "active" : ""}`}
                    onClick={() => setSeasonIdx(i)}
                  >
                    Season {s.season_number}
                    {s.title ? ` — ${s.title}` : ""}
                  </button>
                ))}
              </div>
              <div className="space-y-2">
                {activeSeason.episodes.map((ep) => (
                  <div key={ep.id} className="card flex items-center gap-3 p-3">
                    <span className="badge badge-purple shrink-0">
                      S{activeSeason.season_number} E{ep.episode_number}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">{ep.title}</p>
                      {ep.description && (
                        <p className="truncate text-sm text-[var(--muted)]">{ep.description}</p>
                      )}
                    </div>
                    {ep.runtime_minutes ? (
                      <span className="hidden text-sm text-[var(--muted)] sm:inline">
                        {formatRuntime(ep.runtime_minutes)}
                      </span>
                    ) : null}
                    {ep.video_url ? (
                      <button
                        className="btn btn-primary shrink-0"
                        onClick={() =>
                          setVideo({
                            url: ep.video_url as string,
                            label: `${title.title} — S${activeSeason.season_number} E${ep.episode_number}: ${ep.title}`,
                          })
                        }
                      >
                        ▶ Play
                      </button>
                    ) : (
                      <span className="shrink-0 text-sm text-[var(--muted)]">No video yet</span>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {video && (
        <VideoPlayer url={video.url} title={video.label} onClose={() => setVideo(null)} />
      )}

      {reading && title.pdf_url && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-black/85 p-4"
          onClick={() => setReading(false)}
        >
          <div
            className="card mx-auto max-w-4xl p-4 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="truncate font-bold">{title.title}</h3>
              <button className="btn btn-ghost px-2 py-1" onClick={() => setReading(false)}>
                ✕ Close reader
              </button>
            </div>
            <PdfReader url={title.pdf_url} title={title.title} />
          </div>
        </div>
      )}
    </div>
  );
}
