import { he } from "@/lib/i18n/he";
import { CEO_SHOWS, CeoView, getCeoData, type CeoShow } from "@/features/ceo";

export const metadata = { title: he.stage2.ceo.title };

export default async function CeoPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { show } = await searchParams;
  const picked = CEO_SHOWS.find((s) => s === show) ?? null;
  const data = await getCeoData();
  return <CeoView data={data} show={picked as CeoShow | null} />;
}
