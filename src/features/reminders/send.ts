import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, toLocalDate } from "@/lib/dates";
import { sendPush } from "@/lib/push";
import type { Database } from "@/types/database";
import { dueReminders, reminderMessage } from "./logic";

export type RemindersResult = { due: number; sent: number; expired: number; failed: number };

/**
 * Sends the task reminders whose time has come (stage 9b). Runs every few minutes
 * (Supabase pg_cron → /api/cron/reminders) with the server's client: every query filters explicitly.
 * A reminder goes only to the person who asked for it, and only while they're still in the item.
 */
export async function sendTaskReminders(
  admin: SupabaseClient<Database>,
  now: Date,
): Promise<RemindersResult> {
  const result: RemindersResult = { due: 0, sent: 0, expired: 0, failed: 0 };
  const utcToday = toLocalDate(now, "UTC");
  const { data: tasks, error } = await admin
    .from("tasks")
    .select("id, title, item_id, remind, remind_user_id, scheduled_on, scheduled_at")
    .not("remind", "is", null)
    .is("reminded_at", null)
    .eq("status", "open")
    .gte("scheduled_on", addDays(utcToday, -1))
    .lte("scheduled_on", addDays(utcToday, 1));
  if (error) throw error;
  if (!tasks?.length) return result;

  const userIds = [...new Set(tasks.flatMap((t) => (t.remind_user_id ? [t.remind_user_id] : [])))];
  const { data: profiles } = await admin.from("profiles").select("id, timezone").in("id", userIds);
  const tz = new Map((profiles ?? []).map((p) => [p.id, p.timezone]));
  const { send, expired } = dueReminders(tasks, (id) => tz.get(id), now);
  result.due = send.length;

  const markDone = async (ids: string[]) => {
    if (ids.length)
      await admin.from("tasks").update({ reminded_at: now.toISOString() }).in("id", ids);
  };
  await markDone(expired.map((t) => t.id));
  result.expired = expired.length;
  if (!send.length) return result;

  const itemIds = [...new Set(send.map((t) => t.item_id))];
  const [{ data: items }, { data: members }, { data: subs }] = await Promise.all([
    admin.from("items").select("id, name, archived_at").in("id", itemIds),
    admin.from("item_members").select("item_id, user_id").in("item_id", itemIds),
    admin
      .from("push_subscriptions")
      .select("id, user_id, endpoint, p256dh, auth")
      .in("user_id", [...new Set(send.map((t) => t.remind_user_id as string))]),
  ]);
  const itemName = new Map((items ?? []).filter((i) => !i.archived_at).map((i) => [i.id, i.name]));
  const isMember = new Set((members ?? []).map((m) => `${m.item_id}:${m.user_id}`));

  // Mark first, so a slow or repeated run never sends the same reminder twice.
  await markDone(send.map((t) => t.id));
  for (const task of send) {
    const user = task.remind_user_id as string;
    const name = itemName.get(task.item_id);
    if (!name || !isMember.has(`${task.item_id}:${user}`)) continue;
    const message = reminderMessage(task, name);
    for (const target of (subs ?? []).filter((s) => s.user_id === user)) {
      const status = await sendPush(target, message);
      if (status === "sent") result.sent += 1;
      else if (status === "gone")
        await admin.from("push_subscriptions").delete().eq("id", target.id);
      else result.failed += 1;
    }
  }
  return result;
}
