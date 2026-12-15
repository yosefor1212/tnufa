"use server";

import { isMissingColumn } from "@/lib/supabase/missing-column";
import { createClient } from "@/lib/supabase/server";
import { parsePrefs } from "./prefs";

/** Saves the accessibility settings in my profile (so they follow me to other devices). */
export async function saveA11yPrefs(raw: unknown): Promise<{ ok: boolean }> {
  const prefs = parsePrefs(raw);
  if (!prefs) return { ok: false };
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return { ok: false };
  const { error } = await supabase.from("profiles").update({ a11y_prefs: prefs }).eq("id", userId);
  // Before migration 0018 runs: kept on the device only.
  if (error && !isMissingColumn(error)) return { ok: false };
  return { ok: !error };
}
