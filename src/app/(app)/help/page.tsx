import { he } from "@/lib/i18n/he";
import { HelpView } from "@/features/onboarding";

export const metadata = { title: he.help.title };

export default function HelpPage() {
  return <HelpView />;
}
