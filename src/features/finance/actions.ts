"use server";

import { revalidatePath } from "next/cache";
import { isLocalDate } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { requireProfile } from "@/features/auth";
import { isMissingTable } from "@/lib/supabase/missing-column";
import { createClient } from "@/lib/supabase/server";
import { parseAmount, type FinanceKind } from "./logic";

type Result = { error?: string; success?: string } | undefined;
const UUID = /^[0-9a-f-]{36}$/i;

export async function addFinanceEntry(
  itemId: string,
  input: { kind: string; amount: string; occurredOn: string; category: string; note: string },
): Promise<Result> {
  const f = he.stage3.finance;
  const profile = await requireProfile();
  const kind: FinanceKind | null =
    input.kind === "income" || input.kind === "expense" ? input.kind : null;
  if (!UUID.test(itemId) || !kind) return { error: he.common.genericError };
  const amount = parseAmount(input.amount);
  if (amount === null) return { error: f.errors.amount };
  if (!isLocalDate(input.occurredOn)) return { error: f.errors.date };
  const supabase = await createClient();
  const { error } = await supabase.from("item_finance_entries").insert({
    item_id: itemId,
    kind,
    amount_agorot: amount,
    occurred_on: input.occurredOn,
    category: input.category.trim().slice(0, 40) || null,
    note: input.note.trim().slice(0, 200) || null,
    created_by: profile.id,
  });
  if (isMissingTable(error)) return { error: f.errors.unavailable };
  if (error) return { error: he.items.errors.noPermission };
  revalidatePath(`/items/${itemId}`);
  return { success: he.common.saved };
}

export async function deleteFinanceEntry(entryId: string): Promise<Result> {
  if (!UUID.test(entryId)) return { error: he.common.genericError };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("item_finance_entries")
    .delete()
    .eq("id", entryId)
    .select("item_id");
  if (error || !data?.length) return { error: he.items.errors.noPermission };
  revalidatePath(`/items/${data[0].item_id}`);
  return { success: he.common.saved };
}
