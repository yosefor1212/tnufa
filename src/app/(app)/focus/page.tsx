import { he } from "@/lib/i18n/he";
import { FocusView, getFocusPage } from "@/features/focus";

export const metadata = { title: he.focus.title };

export default async function FocusPage({ searchParams }: PageProps<"/focus">) {
  return <FocusView data={await getFocusPage(await searchParams)} />;
}
