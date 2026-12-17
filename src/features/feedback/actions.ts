"use server";

import { after } from "next/server";
import { headers } from "next/headers";
import { he } from "@/lib/i18n/he";
import { requireProfile } from "@/features/auth";
import { isMissingTable } from "@/lib/supabase/missing-column";
import { createClient } from "@/lib/supabase/server";
import { FEEDBACK_KINDS } from "./kinds";
import { notifyOwnerOfFeedback } from "./notify";

type Result = { error?: string; success?: string } | undefined;

/** Saves one message from the person to the owner. Never shown to anyone else. */
export async function sendFeedback(input: {
  kind: string;
  message: string;
  page: string;
}): Promise<Result> {
  const f = he.feedback;
  const profile = await requireProfile();
  const kind = FEEDBACK_KINDS.find((k) => k === input.kind);
  const message = input.message.trim().slice(0, 2000);
  if (!kind) return { error: he.common.genericError };
  if (!message) return { error: f.errors.empty };
  const agent = (await headers()).get("user-agent")?.slice(0, 300) ?? null;
  const supabase = await createClient();
  const { error } = await supabase.from("feedback").insert({
    user_id: profile.id,
    kind,
    message,
    page: input.page.slice(0, 200) || null,
    user_agent: agent,
  });
  if (isMissingTable(error)) return { error: f.errors.unavailable };
  if (error) return { error: f.errors.limit };
  // After the answer is sent: a phone notification to the owner (best effort).
  after(() => notifyOwnerOfFeedback(kind, message));
  return { success: f.sent };
}
