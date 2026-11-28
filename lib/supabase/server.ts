import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { readServiceRoleKey, readSupabaseConfig } from "./env";

/**
 * Server client with the anon key (reads). Null when not connected.
 */
export function getServerClient(): SupabaseClient | null {
  const config = readSupabaseConfig();
  if (!config) return null;
  return createClient(config.url, config.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * Server client with the service role key (writes and uploads).
 * Null when the service key is not configured.
 */
export function getServiceClient(): SupabaseClient | null {
  const config = readSupabaseConfig();
  const serviceKey = readServiceRoleKey();
  if (!config || !serviceKey) return null;
  return createClient(config.url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** True when the app can talk to a database at all. */
export function isConnected(): boolean {
  return readSupabaseConfig() !== null;
}

/** True when admin writes and uploads are possible. */
export function canWrite(): boolean {
  return getServiceClient() !== null;
}
