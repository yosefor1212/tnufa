import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "@/lib/env";
import type { Database } from "@/types/database";

/**
 * Server-side client with the project's secret key: bypasses RLS. Used only by the
 * scheduled job (cron), never with a user's input. Every query must filter by user itself.
 * Env: SUPABASE_SECRET_KEY (Supabase → Project Settings → API Keys → Secret key).
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return null;
  return createClient<Database>(getSupabaseEnv().url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
