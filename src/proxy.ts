import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/session";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    "/((?!api/cron/|api/billing/webhook/|api/inbound/|api/calendar/|_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|offline.html|opengraph-image|icons/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
