import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { readSupabaseConfig } from "./env";

/**
 * Browser client. Null when the database is not connected — callers must
 * handle the null case and show the "database not connected" state.
 */
export function getBrowserClient(): SupabaseClient | null {
  const config = readSupabaseConfig();
  if (!config) return null;
  return createClient(config.url, config.anonKey);
}
