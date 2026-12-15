import type { PaymentProvider, ProviderId } from "../provider";
import { max } from "./max";
import { payplus } from "./payplus";

const PROVIDERS: Record<ProviderId, PaymentProvider> = { payplus, max };

export function getProvider(id: ProviderId): PaymentProvider {
  return PROVIDERS[id];
}
