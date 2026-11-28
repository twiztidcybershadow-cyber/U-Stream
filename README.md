# U Stream

A public media library for **Movies, TV Shows, Books, and Music** — with
manual sign-in, an admin panel, a built-in PDF reader, a video player, and a
music player. Purple and pink theme throughout.

Built with Next.js 16 (App Router), TypeScript, Tailwind 4, and Supabase
(Postgres + Storage). The library, accounts, and sessions all live in
Supabase, so every visitor sees the same content the admin manages.

## What it does

- **Browse:** home page with a featured hero, Movies / TV Shows / Books /
  Music / My List tabs, search, genre filters, and sorting (newest, A–Z,
  year, top rated). Detail pages for every title.
- **TV shows:** seasons with season tabs and per-episode Play buttons
  (direct MP4 links or YouTube embeds).
- **Books:** built-in PDF reader (pdfjs-dist) with page prev/next, zoom,
  and a page indicator; falls back to the browser's PDF viewer if PDF.js
  cannot render a file.
- **Music:** bottom player bar with prev / play / pause / next and seek.
- **Manual sign-in:** create an account with a username + password and sign
  in with it. No Google / OAuth. Passwords are stored only as salted scrypt
  hashes, sessions are server-side and last 30 days. My List is personal per
  account; signed-out visitors get a shared list in their own browser.
- **Admin Panel (`/admin`):** only the account signed in as
  **TwiztidCyberShadow** (case-insensitive) can use it. The admin can
  add/edit/delete titles of all four types, manage seasons & episodes,
  feature / hide / publish titles, upload posters, backdrops, videos, PDFs,
  and audio to the Supabase Storage bucket `media` (or paste links), and see
  library stats plus an accounts list. There is also an Export library button
  that downloads the whole library as JSON.

## Run it locally

You need Node.js 20+ with npm.

```bash
git clone <your-repo-url>
cd medialibrary
npm install
cp .env.example .env.local   # leave it empty for now
npm run dev                  # http://localhost:3000, "database not connected"
```

With nothing filled in, the app still runs and shows "database not
connected", with an empty library and sign-in disabled.

## Set it up for real (Supabase + Vercel)

### 1. Create a Supabase project

1. Go to https://supabase.com/dashboard and create a new project.
2. Open **SQL Editor → New query**, paste in
   [`supabase/setup.sql`](supabase/setup.sql), and run it. It creates the
   `accounts`, `titles`, `seasons`, `episodes`, `my_list`, and `sessions`
   tables plus the public `media` storage bucket. It is safe to run twice.
3. Open **Project Settings → API** and copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon / publishable key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role key** (secret, server only) → `SUPABASE_SERVICE_ROLE_KEY`

### 2. Push the code to GitHub

Create an empty public repo (for example `MediaLibrary`) on GitHub and push
this folder to it. Do **not** commit `.env.local` — it is gitignored. No
keys or secrets are in the source.

### 3. Create the Vercel project

1. Go to https://vercel.com/new and **Import** the GitHub repo.
2. Leave the framework preset on Next.js and deploy.
3. In the project go to **Settings → Environment Variables** and add the
   three values from step 1:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. **Redeploy** (Deployments → ⋯ → Redeploy) so the new values take effect.

### 4. Make TwiztidCyberShadow the admin

There is no separate admin setup step: **the first account created with the
username `TwiztidCyberShadow` is the admin.** Open the live site, click
**Sign in → Create account**, and create the account with username
`TwiztidCyberShadow` and a password you choose. The Admin Panel tab then
appears in the header for that account only. No other account can open
`/admin` — the server checks the username on every admin action.

## Checks

```bash
npm run typecheck
npm run build
npm start   # http://localhost:3000
```

## Notes

- Uploads go to the `media` bucket through the server (service role key),
  so the bucket's permissive policies are only a demo convenience — the app
  never exposes the service key to the browser.
- Only upload content you have the rights to share.
