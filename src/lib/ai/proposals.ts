import { isLocalDate } from "@/lib/dates";

/**
 * The AI assistant (stage 3) only ever PROPOSES. A proposal is data the person approves one by
 * one; nothing is created, changed or deleted before that. Here: reading the model's answer.
 * The answer is untrusted text, so everything is validated and trimmed, and anything unknown is dropped.
 */
export const MAX_PROPOSALS = 20;

export type TaskProposal = {
  kind: "task";
  title: string;
  /** The exact name of one of the person's items, or null (the person picks). */
  item: string | null;
  urgency: "urgent" | "medium" | "general" | null;
  /** The day to do it, YYYY-MM-DD. */
  day: string | null;
};
export type IdeaProposal = { kind: "idea"; name: string };
export type Proposal = TaskProposal | IdeaProposal;

const URGENCIES = ["urgent", "medium", "general"] as const;

const text = (value: unknown, max: number): string =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";

/** One entry of the model's list → a proposal, or null when it is not a valid one. */
export function toProposal(entry: unknown): Proposal | null {
  if (!entry || typeof entry !== "object") return null;
  const e = entry as Record<string, unknown>;
  if (e.kind === "idea") {
    const name = text(e.name, 120);
    return name ? { kind: "idea", name } : null;
  }
  if (e.kind === "task") {
    const title = text(e.title, 200);
    if (!title) return null;
    const day = typeof e.day === "string" && isLocalDate(e.day) ? e.day : null;
    return {
      kind: "task",
      title,
      item: text(e.item, 120) || null,
      urgency: URGENCIES.find((u) => u === e.urgency) ?? null,
      day,
    };
  }
  return null;
}

/** The model's raw answer (maybe wrapped in prose or a code fence) → at most MAX_PROPOSALS proposals. */
export function parseProposals(raw: string): Proposal[] {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) return [];
  try {
    const data: unknown = JSON.parse(raw.slice(start, end + 1));
    const list = (data as { proposals?: unknown }).proposals;
    if (!Array.isArray(list)) return [];
    return list
      .map(toProposal)
      .filter((p): p is Proposal => p !== null)
      .slice(0, MAX_PROPOSALS);
  } catch {
    return [];
  }
}
