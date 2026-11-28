/** Extract a YouTube video id from a watch, shorts, or youtu.be URL. */
export function youtubeId(url: string | null | undefined): string | null {
  if (!url) return null;
  const m =
    url.match(/[?&]v=([A-Za-z0-9_-]{6,})/) ||
    url.match(/youtu\.be\/([A-Za-z0-9_-]{6,})/) ||
    url.match(/youtube\.com\/shorts\/([A-Za-z0-9_-]{6,})/) ||
    url.match(/youtube\.com\/embed\/([A-Za-z0-9_-]{6,})/);
  return m ? m[1] : null;
}

export function isYouTube(url: string | null | undefined): boolean {
  return youtubeId(url) !== null;
}

export function youtubeEmbed(url: string): string {
  const id = youtubeId(url);
  return id ? `https://www.youtube.com/embed/${id}` : url;
}

export function formatRuntime(minutes: number | null | undefined): string {
  if (!minutes) return "";
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export function posterGradient(seed: string): string {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) % 360;
  const h2 = (h + 60) % 360;
  return `linear-gradient(160deg, hsl(${h} 70% 45%), hsl(${h2} 75% 55%))`;
}
