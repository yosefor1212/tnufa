"use server";

import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";

/** The welcome was seen (finished or skipped). Saved in the profile, so every device knows. */
export async function markOnboarded(): Promise<void> {
  const profile = await requireProfile();
  if (profile.onboarded_at) return;
  const supabase = await createClient();
  await supabase
    .from("profiles")
    .update({ onboarded_at: new Date().toISOString() })
    .eq("id", profile.id);
}
