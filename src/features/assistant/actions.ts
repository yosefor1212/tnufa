"use server";

import { revalidatePath } from "next/cache";
import { todayIn } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { requireProfile } from "@/features/auth";
import { createClient } from "@/lib/supabase/server";
import { aiConfigured, askModel } from "@/lib/ai/anthropic";
import { parseProposals, toProposal, MAX_PROPOSALS, type Proposal } from "@/lib/ai/proposals";
import { listEditableItems, quickAddIdea, quickAddTask } from "@/features/quick-add";

const a = he.stage3.assistant;
const MAX_TEXT = 4000;

export type AskResult = { error: string } | { proposals: Proposal[]; remaining: number };

/**
 * Turns free text into PROPOSALS. Uses one request of the monthly quota (counted in the database,
 * which decides the limit). Nothing is created here: that happens only in approveProposals.
 */
export async function askAssistant(rawText: string): Promise<AskResult> {
  if (!aiConfigured()) return { error: a.errors.notConfigured };
  const text = rawText.trim().slice(0, MAX_TEXT);
  if (!text) return { error: a.errors.empty };
  const profile = await requireProfile();
  const supabase = await createClient();
  const { data: left, error } = await supabase.rpc("consume_ai_request");
  if (error) return { error: a.errors.unavailable };
  if (typeof left !== "number" || left < 0) return { error: a.errors.quota };
  try {
    const { items } = await listEditableItems();
    const answer = await askModel({
      text,
      itemNames: items.map((i) => i.name),
      today: todayIn(profile.timezone),
    });
    const proposals = parseProposals(answer);
    return proposals.length ? { proposals, remaining: left } : { error: a.errors.nothing };
  } catch {
    return { error: a.errors.failed };
  }
}

export type ApproveResult = { error: string } | { created: number; failed: number };

/**
 * Creates exactly what the person approved. The proposals come back from the browser, so each one is
 * validated again, and a task goes only to an item the person may edit.
 */
export async function approveProposals(
  approved: { proposal: unknown; itemId: string | null }[],
): Promise<ApproveResult> {
  await requireProfile();
  const { items, generalId } = await listEditableItems();
  const editable = new Set(items.map((i) => i.id));
  let created = 0;
  let failed = 0;
  for (const entry of approved.slice(0, MAX_PROPOSALS)) {
    const proposal = toProposal(entry.proposal);
    if (!proposal) {
      failed += 1;
      continue;
    }
    if (proposal.kind === "idea") {
      const r = await quickAddIdea(proposal.name);
      if (r && "itemId" in r && r.itemId) created += 1;
      else failed += 1;
      continue;
    }
    const itemId = entry.itemId && editable.has(entry.itemId) ? entry.itemId : generalId;
    if (!itemId) {
      failed += 1;
      continue;
    }
    const fd = new FormData();
    fd.set("title", proposal.title);
    if (proposal.urgency) fd.set("urgency", proposal.urgency);
    if (proposal.day) fd.set("scheduled_on", proposal.day);
    const r = await quickAddTask(itemId, fd);
    if (r && "itemId" in r && r.itemId) created += 1;
    else failed += 1;
  }
  revalidatePath("/items");
  revalidatePath("/today");
  return { created, failed };
}
