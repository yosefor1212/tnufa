"use server";

import { revalidatePath } from "next/cache";
import type { FormResult } from "@/lib/forms";
import { he } from "@/lib/i18n/he";
import { isMissingTable } from "@/lib/supabase/missing-column";
import { createClient } from "@/lib/supabase/server";

export type FeedFormState = FormResult | undefined;

/** Creates my calendar link, or replaces it (the old one stops working). */
export async function renewFeed(prev: FeedFormState, fd: FormData): Promise<FeedFormState> {
  void prev;
  const t = he.calendarFeed;
  const supabase = await createClient();
  const { error } = await supabase.rpc("renew_calendar_feed");
  if (error) {
    return {
      error:
        isMissingTable(error) || error.code === "PGRST202" ? t.notReady : he.common.genericError,
    };
  }
  revalidatePath("/settings");
  return { success: fd.get("had") === "1" ? t.renewed : t.created };
}

export async function revokeFeed(prev: FeedFormState, fd: FormData): Promise<FeedFormState> {
  void prev;
  void fd;
  const supabase = await createClient();
  const { error } = await supabase.rpc("revoke_calendar_feed");
  if (error) return { error: he.common.genericError };
  revalidatePath("/settings");
  return { success: he.calendarFeed.revoked };
}
