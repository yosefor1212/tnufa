import "server-only";
import { sendPush } from "@/lib/push";
import { createAdminClient } from "@/lib/supabase/admin";
import { feedbackPush } from "./message";
import type { FeedbackKind } from "./kinds";

/**
 * Tells the owner, on their phone, that a message arrived. The owner is the account whose email is
 * in FEEDBACK_NOTIFY_EMAIL (set in Vercel, never in the repo); without it, or without the push setup,
 * nothing happens. Never throws: the person's message is already saved and must not fail because of this.
 */
export async function notifyOwnerOfFeedback(kind: FeedbackKind, message: string): Promise<void> {
  try {
    const email = process.env.FEEDBACK_NOTIFY_EMAIL?.trim().toLowerCase();
    const admin = createAdminClient();
    if (!email || !admin) return;
    const { data: owner } = await admin
      .from("profiles")
      .select("id")
      .ilike("email", email)
      .maybeSingle();
    if (!owner) return;
    const { data: subs } = await admin
      .from("push_subscriptions")
      .select("id, endpoint, p256dh, auth")
      .eq("user_id", owner.id);
    const payload = feedbackPush(kind, message);
    for (const sub of subs ?? []) {
      if ((await sendPush(sub, payload)) === "gone") {
        await admin.from("push_subscriptions").delete().eq("id", sub.id).eq("user_id", owner.id);
      }
    }
  } catch (error) {
    console.error("feedback push failed", error instanceof Error ? error.message : error);
  }
}
