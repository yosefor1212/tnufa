import { connection } from "next/server";
import { DEFAULT_TIMEZONE, todayIn } from "@/lib/dates";
import { verifyHmac } from "@/lib/billing/signature";
import {
  emailTaskTitle,
  inboundEmailEnabled,
  parseInboundEmail,
  tokenFromAddresses,
} from "@/lib/inbound-email";
import { parseTaskText } from "@/lib/planning";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Email to task (15ג): the mail provider posts each message sent to tasks+<token>@<domain>.
 * Off until INBOUND_EMAIL_ENABLED=true (503). The raw body must be signed with INBOUND_EMAIL_SECRET
 * (HMAC-SHA256, hex, header x-tnufa-signature) or nothing happens (401). The subject becomes a task
 * in the item the user chose, read like quick add (12א: "מחר ב־17:00 ... דחוף"). Each message once.
 * Unknown addresses get the same answer as known ones, so the webhook doesn't reveal which exist.
 */
export async function POST(request: Request) {
  await connection();
  if (!inboundEmailEnabled()) return Response.json({ error: "disabled" }, { status: 503 });
  const raw = await request.text();
  if (raw.length > 200_000) return Response.json({ error: "too large" }, { status: 413 });
  const secret = process.env.INBOUND_EMAIL_SECRET;
  if (!verifyHmac(raw, request.headers.get("x-tnufa-signature"), secret, "hex")) {
    return Response.json({ error: "bad signature" }, { status: 401 });
  }
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: "bad json" }, { status: 400 });
  }
  const email = parseInboundEmail(body);
  if (!email) return Response.json({ error: "bad email" }, { status: 400 });
  const token = tokenFromAddresses(email.to, process.env.INBOUND_EMAIL_DOMAIN ?? "");
  const title = emailTaskTitle(email);
  if (!token || !title) return Response.json({ ok: true });

  const admin = createAdminClient();
  if (!admin) return Response.json({ error: "SUPABASE_SECRET_KEY is not set" }, { status: 500 });
  const { data: box } = await admin
    .from("email_inboxes")
    .select("user_id")
    .eq("token", token)
    .maybeSingle();
  if (!box) return Response.json({ ok: true });
  const { data: profile } = await admin
    .from("profiles")
    .select("timezone")
    .eq("id", box.user_id)
    .maybeSingle();
  const parsed = parseTaskText(title, {
    today: todayIn(profile?.timezone ?? DEFAULT_TIMEZONE),
    items: [],
  });
  const { data: result, error } = await admin.rpc("create_task_from_email", {
    p_token: token,
    p_message_id: email.messageId,
    p_title: parsed.title || title,
    p_scheduled_on: parsed.scheduled_on,
    p_scheduled_at: parsed.scheduled_at,
    p_urgency: parsed.urgency,
  });
  if (error) {
    console.error("inbound email failed", error.code);
    return Response.json({ ok: false }, { status: 500 });
  }
  return Response.json({ ok: true, result: result === "unknown" ? undefined : result });
}
