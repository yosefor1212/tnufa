"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormResult } from "@/lib/forms";
import { he } from "@/lib/i18n/he";
import { withColumnFallback } from "@/lib/supabase/missing-column";
import { createClient } from "@/lib/supabase/server";
import { parseProfileForm } from "./validation";

export type SettingsFormState = FormResult | undefined;

export async function updateProfile(
  _prev: SettingsFormState,
  formData: FormData,
): Promise<SettingsFormState> {
  const { input, errors } = parseProfileForm(formData);
  if (errors) return { fieldErrors: errors };

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect("/login");

  if (!Object.keys(input).length) return { success: he.settings.savedOk };
  const rest: typeof input = { ...input };
  delete rest.work_start;
  delete rest.work_end;
  // Before migration 0017 runs, save without the working hours.
  const { error } = await withColumnFallback([
    () => supabase.from("profiles").update(input).eq("id", userId),
    () => supabase.from("profiles").update(rest).eq("id", userId),
  ]);
  if (error) return { error: he.common.genericError };
  revalidatePath("/", "layout");
  return { success: he.settings.savedOk };
}

export async function deleteAccount(
  _prev: SettingsFormState,
  formData: FormData,
): Promise<SettingsFormState> {
  if (String(formData.get("confirm") ?? "").trim() !== he.settings.deleteConfirmWord) {
    return { fieldErrors: { confirm: he.settings.deleteConfirmMismatch } };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_my_account");
  if (error) return { error: he.common.genericError };
  await supabase.auth.signOut();
  redirect("/login");
}
