"use server";

import { revalidatePath } from "next/cache";
import { he } from "@/lib/i18n/he";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";

/** Hides an in-app alert for a week ("focus" or "stuck:<itemId>"). */
export async function dismissAlert(kind: string): Promise<{ error?: string } | undefined> {
  if (
    !/^(focus|stuck:[0-9a-f-]{36}|tip:(overdue|too-many-active|no-focus|goal-no-task|stuck))$/i.test(
      kind,
    )
  ) {
    return { error: he.common.genericError };
  }
  const profile = await requireProfile();
  const supabase = await createClient();
  const { error } = await supabase
    .from("dismissed_alerts")
    .upsert(
      { user_id: profile.id, kind, dismissed_at: new Date().toISOString() },
      { onConflict: "user_id,kind" },
    );
  if (error) return { error: he.common.genericError };
  revalidatePath("/today");
  return undefined;
}
