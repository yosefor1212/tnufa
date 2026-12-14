import { requireProfile } from "@/features/auth";
import { OnboardingClient } from "./OnboardingClient";

/** Welcome + tour. Server part: whether this user has seen the welcome (saved in the profile). */
export async function Onboarding() {
  const profile = await requireProfile();
  return <OnboardingClient firstTime={!profile.onboarded_at} />;
}
