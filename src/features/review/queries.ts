import "server-only";
import { periodRange, todayIn } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";
import { loadReview } from "./load";
import type { ItemRef, ReviewData } from "./types";

export async function getReviewData(): Promise<ReviewData & { weeklyEmail: boolean }> {
  const profile = await requireProfile();
  const { review } = await loadReview(await createClient(), profile);
  return { ...review, weeklyEmail: profile.weekly_email };
}

/** This week's focus items, for the "today" screen (archived or paused ones are left out). */
export async function getCurrentFocus(): Promise<ItemRef[]> {
  const profile = await requireProfile();
  const supabase = await createClient();
  const week = periodRange("week", todayIn(profile.timezone), profile.week_start).start;
  const { data: rows } = await supabase
    .from("weekly_focus")
    .select("item_id, position")
    .eq("user_id", profile.id)
    .eq("week_of", week)
    .order("position");
  const ids = (rows ?? []).map((r) => r.item_id);
  if (!ids.length) return [];
  const { data: items } = await supabase
    .from("items")
    .select("id, name, is_paused, archived_at")
    .in("id", ids);
  const byId = new Map((items ?? []).map((i) => [i.id, i]));
  return ids.flatMap((id) => {
    const i = byId.get(id);
    return i && !i.is_paused && !i.archived_at ? [{ id: i.id, name: i.name }] : [];
  });
}
