"use client";

import { useEffect, useRef, useState } from "react";

const WORKER_SRC =
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

/**
 * Built-in PDF reader (pdfjs-dist). If PDF.js cannot load or render the
 * file, it falls back to a plain iframe embed of the same PDF URL.
 */
export default function PdfReader({ url, title }: { url: string; title: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [pdf, setPdf] = useState<any>(null);
  const [page, setPage] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [scale, setScale] = useState(1.15);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = WORKER_SRC;
        const doc = await pdfjs.getDocument(url).promise;
        if (cancelled) return;
        setPdf(doc);
        setNumPages(doc.numPages);
        setLoading(false);
      } catch {
        if (!cancelled) {
          setFailed(true);
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [url]);

  useEffect(() => {
    if (!pdf || !canvasRef.current) return;
    let cancelled = false;
    (async () => {
      try {
        const pg = await pdf.getPage(page);
        if (cancelled) return;
        const viewport = pg.getViewport({ scale });
        const canvas = canvasRef.current;
        if (!canvas) return;
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        await pg.render({ canvasContext: ctx, viewport }).promise;
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pdf, page, scale]);

  if (failed) {
    return (
      <div className="flex h-full flex-col">
        <p className="mb-2 text-sm text-[var(--muted)]">
          PDF.js could not render this file, showing the built-in browser
          viewer instead.
        </p>
        <iframe
          src={url}
          className="min-h-[60vh] w-full flex-1 rounded-lg border border-[var(--line)] bg-white"
          title={title}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          className="btn"
          disabled={page <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          ← Prev
        </button>
        <span className="text-sm tabular-nums">
          {loading ? "Loading…" : `Page ${page} of ${numPages}`}
        </span>
        <button
          className="btn"
          disabled={page >= numPages}
          onClick={() => setPage((p) => Math.min(numPages, p + 1))}
        >
          Next →
        </button>
        <button
          className="btn"
          onClick={() => setScale((s) => Math.max(0.5, s - 0.25))}
          aria-label="Zoom out"
        >
          −
        </button>
        <span className="text-sm tabular-nums">{Math.round(scale * 100)}%</span>
        <button
          className="btn"
          onClick={() => setScale((s) => Math.min(3, s + 0.25))}
          aria-label="Zoom in"
        >
          +
        </button>
      </div>
      <div className="max-h-[65vh] w-full overflow-auto rounded-lg border border-[var(--line)] bg-white p-2 text-center">
        <canvas ref={canvasRef} className="mx-auto max-w-full" />
      </div>
    </div>
  );
}
