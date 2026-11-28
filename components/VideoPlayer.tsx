"use client";

import { isYouTube, youtubeEmbed } from "@/lib/utils";

export default function VideoPlayer({
  url,
  title,
  onClose,
}: {
  url: string;
  title: string;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl overflow-hidden rounded-2xl border border-[var(--line)] bg-black"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3">
          <h3 className="truncate text-sm font-bold text-white">{title}</h3>
          <button className="btn btn-ghost px-2 py-1 text-white" onClick={onClose}>
            ✕ Close
          </button>
        </div>
        {isYouTube(url) ? (
          <iframe
            src={youtubeEmbed(url)}
            className="aspect-video w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            title={title}
          />
        ) : (
          <video src={url} controls autoPlay className="aspect-video w-full bg-black" />
        )}
      </div>
    </div>
  );
}
