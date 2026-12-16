"use server";

import { revalidatePath } from "next/cache";
import { he } from "@/lib/i18n/he";
import { createClient } from "@/lib/supabase/server";
import type { FormResult } from "@/lib/forms";

type Result = FormResult | undefined;
const MAX_NAME = 120;

function refresh(itemId: string) {
  revalidatePath(`/items/${itemId}`);
  revalidatePath("/today");
}

function cleanName(fd: FormData): string {
  return String(fd.get("name") ?? "")
    .trim()
    .slice(0, MAX_NAME);
}

/** A new project in an item (RLS: only someone who can edit the item). The name is unique per item. */
export async function createProject(itemId: string, _prev: Result, fd: FormData): Promise<Result> {
  const name = cleanName(fd);
  const p = he.stage1.projects;
  if (!name) return { fieldErrors: { project_name: p.errors.name } };
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("projects")
    .select("id, name, position")
    .eq("item_id", itemId);
  if (
    (existing ?? []).some((e) => e.name.toLocaleLowerCase("he") === name.toLocaleLowerCase("he"))
  ) {
    return { fieldErrors: { project_name: p.errors.exists } };
  }
  const position = Math.max(0, ...(existing ?? []).map((e) => e.position)) + 1;
  const { data, error } = await supabase
    .from("projects")
    .insert({ item_id: itemId, name, position })
    .select("id");
  if (error || !data?.length) return { error: he.items.errors.noPermission };
  refresh(itemId);
  return { success: he.common.saved };
}

export async function renameProject(projectId: string, name: string): Promise<Result> {
  const clean = name.trim().slice(0, MAX_NAME);
  const p = he.stage1.projects;
  if (!clean) return { error: p.errors.name };
  const supabase = await createClient();
  const { data: project } = await supabase
    .from("projects")
    .select("item_id, is_default")
    .eq("id", projectId)
    .maybeSingle();
  if (!project) return { error: he.items.errors.noPermission };
  if (project.is_default) return { error: p.errors.default };
  const { data: same } = await supabase
    .from("projects")
    .select("id, name")
    .eq("item_id", project.item_id);
  if (
    (same ?? []).some(
      (s) => s.id !== projectId && s.name.toLocaleLowerCase("he") === clean.toLocaleLowerCase("he"),
    )
  ) {
    return { error: p.errors.exists };
  }
  const { data, error } = await supabase
    .from("projects")
    .update({ name: clean })
    .eq("id", projectId)
    .select("id");
  if (error || !data?.length) return { error: he.items.errors.noPermission };
  refresh(project.item_id);
  return { success: he.common.saved };
}

/** Archive / restore a project. Its tasks stay (they show under the project in the archive list). */
export async function setProjectArchived(projectId: string, archived: boolean): Promise<Result> {
  const supabase = await createClient();
  const { data: project } = await supabase
    .from("projects")
    .select("item_id, is_default")
    .eq("id", projectId)
    .maybeSingle();
  if (!project) return { error: he.items.errors.noPermission };
  if (project.is_default) return { error: he.stage1.projects.errors.default };
  const { data, error } = await supabase
    .from("projects")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", projectId)
    .select("id");
  if (error || !data?.length) return { error: he.items.errors.noPermission };
  refresh(project.item_id);
  return { success: he.common.saved };
}
