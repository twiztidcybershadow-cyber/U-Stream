"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { signOut } from "@/lib/actions";
import AuthDialog from "./AuthDialog";

interface SessionInfo {
  connected: boolean;
  account: { id: string; username: string } | null;
  isAdmin: boolean;
}

const NAV = [
  { href: "/", label: "Home", tab: "all" },
  { href: "/?tab=movies", label: "Movies", tab: "movies" },
  { href: "/?tab=tv", label: "TV Shows", tab: "tv" },
  { href: "/?tab=books", label: "Books", tab: "books" },
  { href: "/?tab=music", label: "Music", tab: "music" },
  { href: "/?tab=mylist", label: "My List", tab: "mylist" },
];

export default function Header({ session }: { session: SessionInfo }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [authOpen, setAuthOpen] = useState(false);
  const currentTab = pathname === "/admin" ? "" : searchParams.get("tab") ?? "all";

  async function handleSignOut() {
    await signOut();
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[#150a24]/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
        <Link href="/" className="text-xl font-black tracking-tight">
          <span className="text-white">U</span>{" "}
          <span className="grad-text">Stream</span>
        </Link>
        <nav className="flex flex-1 flex-wrap items-center gap-1 overflow-x-auto scrollbar-thin">
          {NAV.map((item) => {
            const active = pathname === "/" && currentTab === item.tab;
            return (
              <Link
                key={item.tab}
                href={item.href}
                className={`rounded-lg px-3 py-1.5 text-sm font-semibold whitespace-nowrap ${
                  active ? "text-white" : "text-[var(--muted)] hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          {session.isAdmin && (
            <Link
              href="/admin"
              className="rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 px-3 py-1.5 text-sm font-bold text-white whitespace-nowrap"
            >
              Admin Panel
            </Link>
          )}
        </nav>
        <div className="flex items-center gap-2">
          {session.account ? (
            <>
              <span className="hidden text-sm text-[var(--muted)] sm:inline">
                {session.account.username}
                {session.isAdmin && (
                  <span className="badge badge-purple ml-2">Admin</span>
                )}
              </span>
              <button className="btn btn-ghost" onClick={handleSignOut}>
                Sign out
              </button>
            </>
          ) : (
            <button
              className="btn btn-primary"
              disabled={!session.connected}
              title={
                session.connected
                  ? "Sign in"
                  : "Sign-in needs the database connected"
              }
              onClick={() => setAuthOpen(true)}
            >
              Sign in
            </button>
          )}
        </div>
      </div>
      {authOpen && (
        <AuthDialog
          onClose={() => {
            setAuthOpen(false);
            router.refresh();
          }}
        />
      )}
    </header>
  );
}
