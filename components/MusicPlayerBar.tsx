"use client";

import { useEffect, useRef, useState } from "react";
import type { Track } from "@/lib/player";

/** Fixed bottom music player bar. Plays whatever the app sends it. */
export default function MusicPlayerBar() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    function onPlay(e: Event) {
      const detail = (e as CustomEvent<{ tracks: Track[]; index: number }>).detail;
      setTracks(detail.tracks);
      setIndex(detail.index);
      setPlaying(true);
    }
    window.addEventListener("ustream:play", onPlay);
    return () => window.removeEventListener("ustream:play", onPlay);
  }, []);

  const track = tracks[index];

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !track) return;
    audio.src = track.audio_url;
    audio.play().catch(() => setPlaying(false));
  }, [track, index]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) audio.play().catch(() => setPlaying(false));
    else audio.pause();
  }, [playing]);

  if (!track) return null;

  function step(dir: 1 | -1) {
    setIndex((i) => (i + dir + tracks.length) % tracks.length);
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--line)] bg-[#1e0f33]/95 backdrop-blur">
      <audio
        ref={audioRef}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onEnded={() => step(1)}
      />
      <div className="mx-auto flex w-full max-w-7xl items-center gap-3 px-4 py-2.5">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold">{track.title}</p>
          <p className="truncate text-xs text-[var(--muted)]">
            {track.artist ?? "Unknown artist"}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button className="btn btn-ghost px-2 py-1" onClick={() => step(-1)} aria-label="Previous">
            ⏮
          </button>
          <button
            className="btn btn-primary px-3 py-1"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? "Pause" : "Play"}
          >
            {playing ? "⏸" : "▶"}
          </button>
          <button className="btn btn-ghost px-2 py-1" onClick={() => step(1)} aria-label="Next">
            ⏭
          </button>
        </div>
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.1}
          value={time}
          onChange={(e) => {
            const v = Number(e.target.value);
            setTime(v);
            if (audioRef.current) audioRef.current.currentTime = v;
          }}
          className="hidden w-48 accent-fuchsia-500 sm:block"
          aria-label="Seek"
        />
        <span className="hidden text-xs text-[var(--muted)] tabular-nums sm:inline">
          {Math.floor(time / 60)}:{String(Math.floor(time % 60)).padStart(2, "0")} /{" "}
          {Math.floor(duration / 60)}:{String(Math.floor(duration % 60)).padStart(2, "0")}
        </span>
        <button
          className="btn btn-ghost px-2 py-1"
          onClick={() => {
            setTracks([]);
            setPlaying(false);
          }}
          aria-label="Close player"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
