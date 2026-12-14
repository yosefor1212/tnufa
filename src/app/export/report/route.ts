import type { NextRequest } from "next/server";
import { csvHeaders } from "@/lib/csv";
import { formatPeriodDates } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { reportCsv } from "@/features/export";
import { getReport } from "@/features/reports";

export async function GET(request: NextRequest) {
  const data = await getReport(Object.fromEntries(request.nextUrl.searchParams));
  const dates = formatPeriodDates(data.params.period, data.params.date, data.weekStart);
  return new Response(reportCsv(data), { headers: csvHeaders(he.export.files.report(dates)) });
}
