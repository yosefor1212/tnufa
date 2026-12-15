import { he } from "@/lib/i18n/he";
import { PricingView } from "@/features/billing";

export const metadata = { title: he.billing.pricing.title };

export default function PricingPage() {
  return <PricingView />;
}
