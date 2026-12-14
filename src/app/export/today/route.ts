import { csvHeaders } from "@/lib/csv";
import { he } from "@/lib/i18n/he";
import { todayCsv } from "@/features/export";
import { getTodayData } from "@/features/today";

export async function GET() {
  const data = await getTodayData();
  return new Response(todayCsv(data), { headers: csvHeaders(he.export.files.today(data.today)) });
}
