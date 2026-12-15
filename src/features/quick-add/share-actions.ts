"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { fieldErrors, type FormResult } from "@/lib/forms";
import { he } from "@/lib/i18n/he";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";
import { SHARE_DETAILS_MAX, SHARE_NAME_MAX, taskTitle } from "./share";

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

/** Saves what was shared (15ב) as a new idea, or as a task on one of my items. Then opens it. */
export async function saveShared(
  _prev: FormResult | undefined,
  fd: FormData,
): Promise<FormResult | undefined> {
  const s = he.share;
  const as = text(fd, "as") === "task" ? "task" : "idea";
  const name = text(fd, "name");
  const itemId = text(fd, "item");
  const url = text(fd, "url");
  const missing = fieldErrors({
    "share-name": name ? null : he.forms.required(as === "task" ? s.taskName : s.name),
    "share-item":
      as === "task" && !/^[0-9a-f-]{36}$/i.test(itemId) ? he.forms.required(s.item) : null,
  });
  if (Object.keys(missing).length) return { fieldErrors: missing };
  if (as === "idea" && name.length > SHARE_NAME_MAX) {
    return { fieldErrors: { "share-name": he.forms.tooLong(s.name, SHARE_NAME_MAX) } };
  }

  const supabase = await createClient();
  let target: string;
  if (as === "idea") {
    const profile = await requireProfile();
    const { data, error } = await supabase
      .from("items")
      .insert({
        owner_id: profile.id,
        name,
        type: "idea",
        notes: text(fd, "details").slice(0, SHARE_DETAILS_MAX) || null,
      })
      .select("id")
      .single();
    if (error || !data) return { error: he.common.genericError };
    target = data.id;
  } else {
    const { data, error } = await supabase
      .from("tasks")
      .insert({ item_id: itemId, title: taskTitle(name, /^https?:\/\//i.test(url) ? url : null) })
      .select("id");
    if (error || !data?.length) {
      return {
        error: error?.code === "42501" ? he.tasks.errors.noPermission : he.common.genericError,
      };
    }
    target = itemId;
  }
  revalidatePath("/items");
  revalidatePath("/today");
  redirect(`/items/${target}`);
}
