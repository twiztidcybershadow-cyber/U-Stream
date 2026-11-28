export interface Track {
  id: string;
  title: string;
  artist?: string | null;
  audio_url: string;
  poster_url?: string | null;
}

/** Ask the bottom music player (in the layout) to play a queue of tracks. */
export function playTracks(tracks: Track[], index: number): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("ustream:play", { detail: { tracks, index } }),
  );
}
