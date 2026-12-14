"use server";

import { revalidatePath } from "next/cache";
import { he } from "@/lib/i18n/he";
import { isLocalDate } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";
import { FOCUS_SIZE } from "./logic";

type Result = { error?: string; success?: string } | undefined;

/** Replaces my focus for one week with up to 3 items (in the order given). */
export async function saveWeeklyFocus(weekOf: string, itemIds: string[]): Promise<Result> {
  const unique = [...new Set(itemIds)].filter((id) => /^[0-9a-f-]{36}$/i.test(id));
  if (!isLocalDate(weekOf) || unique.length > FOCUS_SIZE) return { error: he.common.genericError };
  const profile = await requireProfile();
  const supabase = await createClient();
  const { error: delError } = await supabase
    .from("weekly_focus")
    .delete()
    .eq("user_id", profile.id)
    .eq("week_of", weekOf);
  if (delError) return { error: he.common.genericError };
  if (unique.length) {
    const { error } = await supabase.from("weekly_focus").insert(
      unique.map((item_id, i) => ({
        user_id: profile.id,
        week_of: weekOf,
        item_id,
        position: i + 1,
      })),
    );
    if (error) return { error: he.common.genericError };
  }
  revalidatePath("/review");
  revalidatePath("/today");
  return { success: he.review.focusSaved };
}

export async function setWeeklyEmail(on: boolean): Promise<Result> {
  const profile = await requireProfile();
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ weekly_email: on })
    .eq("id", profile.id);
  if (error) return { error: he.common.genericError };
  revalidatePath("/review");
  revalidatePath("/settings");
  return { success: on ? he.review.emailOn : he.review.emailOff };
}
