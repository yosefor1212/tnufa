import "server-only";
import { aiConfigured } from "@/lib/ai/anthropic";
import { aiMonthlyLimit } from "@/lib/ai/quota";
import { requireProfile } from "@/features/auth";
import { createClient } from "@/lib/supabase/server";
import { listEditableItems } from "@/features/quick-add";

export type AssistantData = {
  configured: boolean;
  limit: number;
  /** Requests left this month (never below 0). */
  remaining: number;
  items: { id: string; name: string }[];
  hasGeneral: boolean;
};

export async function getAssistantData(): Promise<AssistantData> {
  const profile = await requireProfile();
  const supabase = await createClient();
  const month = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
    year: "numeric",
    month: "2-digit",
  })
    .format(new Date())
    .slice(0, 7);
  const [{ data: usage }, targets] = await Promise.all([
    // Before migration 0040 there is no table: nothing used yet.
    supabase.from("ai_usage").select("used").eq("month", month).maybeSingle(),
    listEditableItems(),
  ]);
  const limit = aiMonthlyLimit(profile, new Date());
  return {
    configured: aiConfigured(),
    limit,
    remaining: Math.max(0, limit - (usage?.used ?? 0)),
    items: targets.items,
    hasGeneral: targets.generalId !== null,
  };
}
