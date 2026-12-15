import { he } from "@/lib/i18n/he";
import { ShareView } from "@/features/quick-add";

export const metadata = { title: he.share.title };

/** 15ב: the PWA share target (manifest share_target → /share?title=&text=&url=). */
export default async function SharePage({ searchParams }: PageProps<"/share">) {
  return <ShareView params={await searchParams} />;
}
