"use server";

import { revalidatePath } from "next/cache";
import { todayIn } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { requireProfile } from "@/features/auth";
import { createClient } from "@/lib/supabase/server";
import { aiConfigured, askModel } from "@/lib/ai/anthropic";
import {
  parseProposals,
  toProposal,
  MAX_KNOWN_TASKS,
  MAX_PROPOSALS,
  type KnownTask,
  type Proposal,
} from "@/lib/ai/proposals";
import { deleteTask, setTaskDone } from "@/features/tasks";
import { listEditableItems, quickAddIdea, quickAddTask } from "@/features/quick-add";

const a = he.stage3.assistant;
const MAX_TEXT = 4000;

/** The person's newest open tasks in items they can edit: the only tasks the assistant may point at. */
async function openTasks(editableItemIds: string[]): Promise<KnownTask[]> {
  if (!editableItemIds.length) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("tasks")
    .select("id, title")
    .in("item_id", editableItemIds)
    .eq("status", "open")
    .order("created_at", { ascending: false })
    .limit(MAX_KNOWN_TASKS);
  return data ?? [];
}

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
    const known = await openTasks(items.map((i) => i.id));
    const answer = await askModel({
      text,
      itemNames: items.map((i) => i.name),
      tasks: known,
      today: todayIn(profile.timezone),
    });
    const proposals = parseProposals(answer, known);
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
  confirmedDelete = false,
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
    if (proposal.kind === "complete" || proposal.kind === "delete" || proposal.kind === "rename") {
      if (await applyChange(proposal, confirmedDelete)) created += 1;
      else failed += 1;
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

/** One approved change to an existing task. Runs under the person's own permissions (RLS). */
async function applyChange(
  proposal: Extract<Proposal, { taskId: string }>,
  confirmedDelete: boolean,
): Promise<boolean> {
  if (proposal.kind === "delete") {
    // Deleting needs its own explicit confirmation on top of the approval.
    if (!confirmedDelete) return false;
    return !(await deleteTask(proposal.taskId));
  }
  if (proposal.kind === "complete") return !(await setTaskDone(proposal.taskId, true));
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .update({ title: proposal.newTitle })
    .eq("id", proposal.taskId)
    .select("item_id");
  if (error || !data?.length) return false;
  revalidatePath(`/items/${data[0].item_id}`);
  return true;
}
