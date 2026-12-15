import { getSiteUrl } from "@/lib/env";
import { he } from "@/lib/i18n/he";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";
import { taskIcs } from "@/features/export";

/** "Add to calendar": a .ics file for one task, with a built-in alert (stage 9b). */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("not found", { status: 404 });
  const profile = await requireProfile();
  const supabase = await createClient();
  // RLS: only tasks of items I'm in.
  const { data: task } = await supabase.from("tasks").select("*").eq("id", id).maybeSingle();
  if (!task) return new Response("not found", { status: 404 });
  const { data: item } = await supabase
    .from("items")
    .select("name")
    .eq("id", task.item_id)
    .maybeSingle();
  const ics = taskIcs(task, {
    itemName: item?.name ?? "",
    url: `${getSiteUrl()}/items/${task.item_id}`,
    timeZone: profile.timezone,
    now: new Date(),
  });
  if (!ics) return new Response(he.planning.calendar.noDay, { status: 400 });
  const name = he.planning.calendar.fileName(task.title.replace(/[\\/:*?"<>|]/g, " "));
  return new Response(ics, {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": `attachment; filename="task.ics"; filename*=UTF-8''${encodeURIComponent(name)}`,
      "cache-control": "private, no-store",
    },
  });
}
