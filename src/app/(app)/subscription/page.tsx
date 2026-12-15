import { he } from "@/lib/i18n/he";
import { SubscriptionView } from "@/features/billing";

export const metadata = { title: he.billing.subscription.title };

export default function SubscriptionPage() {
  return <SubscriptionView />;
}
