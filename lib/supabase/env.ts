export const SUPABASE_URL_ENV = "NEXT_PUBLIC_SUPABASE_URL";
export const SUPABASE_KEY_ENV = "NEXT_PUBLIC_SUPABASE_ANON_KEY";
export const SUPABASE_SERVICE_KEY_ENV = "SUPABASE_SERVICE_ROLE_KEY";

export type SupabaseConfig = { url: string; anonKey: string };

/**
 * One setting, read from the environment when the request comes in.
 * Reflect.get on purpose: the bundler replaces every plain read of a
 * NEXT_PUBLIC setting (also through a constant name) by the value it sees
 * while building, which would freeze whatever was in .env.local at build
 * time into the image. It cannot see through this, so the same build runs
 * with whatever is in the Vercel project settings.
 */
function runtimeEnv(name: string): string | undefined {
  const value: unknown = Reflect.get(process.env, name);
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

/**
 * Reads the Supabase settings on the server at request time. Null when
 * either is missing: the site then runs in "database not connected" mode.
 */
export function readSupabaseConfig(): SupabaseConfig | null {
  const url = runtimeEnv(SUPABASE_URL_ENV);
  const key = runtimeEnv(SUPABASE_KEY_ENV);
  if (!url || !key) return null;
  return { url, anonKey: key };
}

/** Server-only service role key, read at request time. Null when unset. */
export function readServiceRoleKey(): string | null {
  return runtimeEnv(SUPABASE_SERVICE_KEY_ENV) ?? null;
}
