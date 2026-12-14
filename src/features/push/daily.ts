import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { todayIn } from "@/lib/dates";
import { sendPush, type PushTarget } from "@/lib/push";
import type { Database } from "@/types/database";
import {
  morningMessage,
  morningTasks,
  newlyOverdue,
  overdueMessage,
  type PushMessage,
} from "./messages";

export type DailyPushResult = { users: number; sent: number; failed: number; removed: number };

/**
 * The morning notifications (stage 8f), run by the daily cron with the server's client:
 * every query filters by user explicitly. Each user gets at most two notifications a day.
 */
export async function sendDailyPushes(
  admin: SupabaseClient<Database>,
  now: Date,
): Promise<DailyPushResult> {
  const result: DailyPushResult = { users: 0, sent: 0, failed: 0, removed: 0 };
  const { data: subs, error } = await admin
    .from("push_subscriptions")
    .select("id, user_id, endpoint, p256dh, auth");
  if (error) throw error;
  const byUser = new Map<string, (PushTarget & { id: string })[]>();
  for (const s of subs ?? []) byUser.set(s.user_id, [...(byUser.get(s.user_id) ?? []), s]);
  if (!byUser.size) return result;

  const { data: profiles } = await admin
    .from("profiles")
    .select("id, timezone, push_morning, push_overdue")
    .in("id", [...byUser.keys()]);

  for (const p of profiles ?? []) {
    if (!p.push_morning && !p.push_overdue) continue;
    const today = todayIn(p.timezone, now);
    const { data: members } = await admin
      .from("item_members")
      .select("item_id")
      .eq("user_id", p.id)
      .in("role", ["owner", "editor"]);
    const memberIds = (members ?? []).map((m) => m.item_id);
    if (!memberIds.length) continue;
    const { data: items } = await admin
      .from("items")
      .select("id")
      .in("id", memberIds)
      .is("archived_at", null)
      .eq("is_paused", false);
    const itemIds = (items ?? []).map((i) => i.id);
    if (!itemIds.length) continue;
    const [{ data: tasks }, { data: selections }] = await Promise.all([
      admin
        .from("tasks")
        .select("id, title, status, assignee_id, due_on")
        .in("item_id", itemIds)
        .eq("status", "open"),
      admin.from("today_selections").select("task_id").eq("user_id", p.id).is("removed_at", null),
    ]);
    const selected = new Set((selections ?? []).map((s) => s.task_id));

    const messages: PushMessage[] = [];
    if (p.push_morning) {
      const m = morningMessage(morningTasks(tasks ?? [], selected, p.id, today));
      if (m) messages.push(m);
    }
    if (p.push_overdue) {
      const m = overdueMessage(newlyOverdue(tasks ?? [], p.id, today));
      if (m) messages.push(m);
    }
    if (!messages.length) continue;
    result.users += 1;

    for (const target of byUser.get(p.id) ?? []) {
      for (const message of messages) {
        const status = await sendPush(target, message);
        if (status === "sent") result.sent += 1;
        else if (status === "gone") {
          await admin.from("push_subscriptions").delete().eq("id", target.id);
          result.removed += 1;
          break;
        } else result.failed += 1;
      }
    }
  }
  return result;
}
