"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { todayIn } from "@/lib/dates";
import type { FormResult } from "@/lib/forms";
import { he } from "@/lib/i18n/he";
import { parsePlanSubmission } from "@/lib/planning";
import { withColumnFallback } from "@/lib/supabase/missing-column";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";

/**
 * "That's my day": saves today + the planned hour on every task in the plan (a task scheduled
 * for today joins the today list by itself), and optionally a reminder 10 minutes before.
 * RLS allows it only on tasks of items I can edit.
 */
export async function savePlan(_prev: FormResult | undefined, fd: FormData): Promise<FormResult> {
  const plan = parsePlanSubmission(fd.get("plan"));
  if (!plan) return { error: he.planning.planner.invalid };
  const remind10 = fd.get("remind10") === "on";
  const profile = await requireProfile();
  const supabase = await createClient();
  const today = todayIn(profile.timezone);

  const results = await Promise.all(
    plan.map(({ id, at }) => {
      const base = { scheduled_on: today, scheduled_at: at };
      return withColumnFallback([
        () =>
          supabase
            .from("tasks")
            .update(remind10 ? { ...base, remind: "before10" as const } : base)
            .eq("id", id)
            .eq("status", "open")
            .select("id"),
        () => supabase.from("tasks").update(base).eq("id", id).eq("status", "open").select("id"),
      ]);
    }),
  );
  if (results.some((r) => r.error)) return { error: he.common.genericError };
  revalidatePath("/today");
  redirect(`/today?planned=${results.filter((r) => r.data?.length).length}`);
}
