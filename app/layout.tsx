import type { Metadata } from "next";
import { Suspense } from "react";
import { getSessionState } from "@/lib/actions";
import Header from "@/components/Header";
import MusicPlayerBar from "@/components/MusicPlayerBar";
import "./globals.css";

export const metadata: Metadata = {
  title: "U Stream — Movies, TV Shows, Books & Music",
  description:
    "U Stream is a public media library for movies, TV shows, books, and music.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSessionState();
  return (
    <html lang="en">
      <body>
        <Suspense>
          <Header session={session} />
        </Suspense>
        <main className="mx-auto w-full max-w-7xl px-4 pb-28 pt-4 sm:px-6">
          {!session.connected && (
            <div className="mb-4 rounded-xl border border-fuchsia-500/40 bg-fuchsia-500/10 px-4 py-3 text-sm text-fuchsia-200">
              <strong>Database not connected.</strong> Set{" "}
              <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in the Vercel project
              settings (see README) to load the library and enable sign-in.
            </div>
          )}
          {children}
        </main>
        <footer className="border-t border-[var(--line)] py-6 text-center text-sm text-[var(--muted)]">
          <p>
            <span className="font-bold text-white">U</span>{" "}
            <span className="grad-text font-bold">Stream</span> — Movies, TV
            Shows, Books &amp; Music
          </p>
          <p className="mt-1">
            Only upload content you have the rights to share.
          </p>
        </footer>
        <MusicPlayerBar />
      </body>
    </html>
  );
}
