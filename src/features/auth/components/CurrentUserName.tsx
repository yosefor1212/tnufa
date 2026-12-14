import { he } from "@/lib/i18n/he";
import { requireProfile } from "../queries";

export async function CurrentUserName() {
  const profile = await requireProfile();
  return <>{profile.display_name || he.nav.settings}</>;
}
