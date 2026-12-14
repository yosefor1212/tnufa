import "server-only";
import webpush from "web-push";
import { getSiteUrl } from "@/lib/env";
import { VAPID_PUBLIC_KEY } from "./public-key";

export type PushPayload = { title: string; body: string; url: string; tag?: string };
export type PushTarget = { endpoint: string; p256dh: string; auth: string };
/** "gone" = the device unsubscribed or the subscription expired: delete it. */
export type PushResult = "sent" | "gone" | "failed" | "not_configured";

export function isPushConfigured(): boolean {
  return Boolean(process.env.VAPID_PRIVATE_KEY);
}

/** Sends one notification. Env: VAPID_PRIVATE_KEY (secret), optional VAPID_SUBJECT (mailto: or https URL). */
export async function sendPush(target: PushTarget, payload: PushPayload): Promise<PushResult> {
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!privateKey) return "not_configured";
  try {
    await webpush.sendNotification(
      { endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } },
      JSON.stringify(payload),
      {
        vapidDetails: {
          subject: process.env.VAPID_SUBJECT ?? getSiteUrl(),
          publicKey: VAPID_PUBLIC_KEY,
          privateKey,
        },
        TTL: 12 * 60 * 60,
        urgency: "normal",
        timeout: 10_000,
      },
    );
    return "sent";
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) return "gone";
    console.error("sendPush failed", status ?? (error instanceof Error ? error.message : error));
    return "failed";
  }
}
