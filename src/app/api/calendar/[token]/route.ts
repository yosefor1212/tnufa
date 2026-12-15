import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildFeed, parseFeedFilters } from "@/features/calendar";

/**
 * Personal calendar feed (11c): /api/calendar/<token>.ics?kind=meeting&timed=1...
 * No login (calendar apps can't log in): the token is the secret. Renewing it in settings
 * stops the old link at once.
 */
export async function GET(request: Request, ctx: RouteContext<"/api/calendar/[token]">) {
  await connection();
  const { token: raw } = await ctx.params;
  const token = raw.replace(/\.ics$/i, "");
  if (!/^[0-9a-f-]{36}$/i.test(token)) return new Response("not found", { status: 404 });
  const admin = createAdminClient();
  if (!admin) return new Response("not configured", { status: 503 });
  const filters = parseFeedFilters(new URL(request.url).searchParams);
  const ics = await buildFeed(admin, token, filters, new Date());
  if (!ics) return new Response("not found", { status: 404 });
  return new Response(ics, {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": 'inline; filename="tnufa.ics"',
      "cache-control": "private, max-age=300",
    },
  });
}
