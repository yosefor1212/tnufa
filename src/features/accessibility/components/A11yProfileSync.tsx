import { requireProfile } from "@/features/auth";
import { A11ySync } from "./A11ySync";

/** Signed-in pages: hands the profile's saved accessibility settings to the menu. */
export async function A11yProfileSync() {
  const profile = await requireProfile();
  return <A11ySync saved={profile.a11y_prefs ?? null} />;
}
