import { he } from "@/lib/i18n/he";
import { MAX_CHECKLIST, MAX_CHECKLIST_TITLE, TASK_KINDS, URGENCIES } from "@/lib/planning";
import type { TaskKind, TaskUrgency } from "@/types/database";

/** 12ה: what a template holds. Built-in ones come from he-templates, personal ones from item_templates. */
export type TemplateTask = {
  title: string;
  urgency?: TaskUrgency | null;
  duration_min?: number | null;
  kind?: TaskKind;
  checklist?: string[];
};
export type TemplatePayload = {
  description?: string | null;
  tags?: string[];
  tasks: TemplateTask[];
};

export const MAX_TEMPLATE_TASKS = 40;

/** A template choice in the new-item form: "b:<key>" built-in, "u:<id>" mine. */
export type TemplateOption = { value: string; name: string; taskCount: number; mine: boolean };

export const BUILTIN = he.templates.builtin;
export type BuiltinKey = keyof typeof BUILTIN;

const str = (v: unknown, max: number) =>
  typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null;

/** Reads a stored payload; anything unexpected is dropped, never trusted. */
export function parsePayload(raw: unknown): TemplatePayload {
  const r =
    raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const tasks = (Array.isArray(r.tasks) ? r.tasks : []).flatMap((t): TemplateTask[] => {
    if (!t || typeof t !== "object") return [];
    const o = t as Record<string, unknown>;
    const title = str(o.title, 200);
    if (!title) return [];
    const minutes = typeof o.duration_min === "number" ? o.duration_min : null;
    return [
      {
        title,
        urgency: URGENCIES.find((u) => u === o.urgency) ?? null,
        duration_min:
          minutes !== null && Number.isInteger(minutes) && minutes >= 5 && minutes <= 600
            ? minutes
            : null,
        kind: TASK_KINDS.find((k) => k === o.kind) ?? "task",
        checklist: (Array.isArray(o.checklist) ? o.checklist : [])
          .map((c) => str(c, MAX_CHECKLIST_TITLE))
          .filter((c): c is string => c !== null)
          .slice(0, MAX_CHECKLIST),
      },
    ];
  });
  return {
    description: str(r.description, 500),
    tags: (Array.isArray(r.tags) ? r.tags : [])
      .map((t) => str(t, 30))
      .filter((t): t is string => t !== null && !/[,#]/.test(t))
      .slice(0, 10),
    tasks: tasks.slice(0, MAX_TEMPLATE_TASKS),
  };
}

export function builtinOptions(): TemplateOption[] {
  return (Object.keys(BUILTIN) as BuiltinKey[]).map((key) => ({
    value: `b:${key}`,
    name: BUILTIN[key].name,
    taskCount: BUILTIN[key].tasks.length,
    mine: false,
  }));
}

/** "b:launch" / "u:<uuid>", or null for anything else. */
export function parseTemplateRef(raw: string): { builtin: BuiltinKey } | { id: string } | null {
  if (raw.startsWith("b:") && raw.slice(2) in BUILTIN)
    return { builtin: raw.slice(2) as BuiltinKey };
  if (/^u:[0-9a-f-]{36}$/i.test(raw)) return { id: raw.slice(2) };
  return null;
}
