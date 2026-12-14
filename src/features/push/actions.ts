"use server";

import { revalidatePath } from "next/cache";
import { he } from "@/lib/i18n/he";
import { isPushConfigured, sendPush } from "@/lib/push";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";

type Result = { error?: string; success?: string } | undefined;
export type BrowserSubscription = { endpoint: string; keys: { p256dh: string; auth: string } };

const valid = (s: BrowserSubscription) =>
  /^https:\/\//.test(s.endpoint) &&
  s.endpoint.length < 2000 &&
  typeof s.keys?.p256dh === "string" &&
  typeof s.keys?.auth === "string" &&
  s.keys.p256dh.length < 200 &&
  s.keys.auth.length < 100;

/** Saves this device's subscription (replacing an older one with the same endpoint). */
export async function savePushSubscription(
  sub: BrowserSubscription,
  userAgent: string,
): Promise<Result> {
  if (!valid(sub)) return { error: he.push.failed };
  const profile = await requireProfile();
  const supabase = await createClient();
  await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
  const { error } = await supabase.from("push_subscriptions").insert({
    user_id: profile.id,
    endpoint: sub.endpoint,
    p256dh: sub.keys.p256dh,
    auth: sub.keys.auth,
    user_agent: userAgent.slice(0, 300),
  });
  if (error) return { error: he.push.failed };
  revalidatePath("/settings");
  return { success: he.push.enabledOk };
}

export async function removePushSubscription(endpoint: string): Promise<Result> {
  const supabase = await createClient();
  await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
  revalidatePath("/settings");
  return { success: he.push.disabledOk };
}

export async function setPushPrefs(prefs: { morning: boolean; overdue: boolean }): Promise<Result> {
  const profile = await requireProfile();
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ push_morning: prefs.morning, push_overdue: prefs.overdue })
    .eq("id", profile.id);
  if (error) return { error: he.common.genericError };
  revalidatePath("/settings");
  return { success: he.push.prefsSaved };
}

/** Sends a test notification to all my devices. */
export async function sendTestPush(): Promise<Result> {
  if (!isPushConfigured()) return { error: he.push.notConfigured };
  const profile = await requireProfile();
  const supabase = await createClient();
  const { data: subs } = await supabase
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .eq("user_id", profile.id);
  if (!subs?.length) return { error: he.push.testNone };
  let sent = 0;
  for (const s of subs) {
    const status = await sendPush(s, {
      title: he.push.testTitle,
      body: he.push.testBody,
      url: "/settings",
      tag: "test",
    });
    if (status === "sent") sent += 1;
    if (status === "gone") await supabase.from("push_subscriptions").delete().eq("id", s.id);
  }
  return sent ? { success: he.push.testSent } : { error: he.push.failed };
}
