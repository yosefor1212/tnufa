import type { Metadata } from "next";
import { he } from "@/lib/i18n/he";
import { LandingView } from "@/features/landing";

export const metadata: Metadata = {
  title: { absolute: `${he.app.name}: ${he.landing.hero.title}` },
  description: he.app.description,
};

/** The public home page. Signed-in visitors are sent to "היום" by src/proxy.ts. */
export default function Home() {
  return <LandingView />;
}
