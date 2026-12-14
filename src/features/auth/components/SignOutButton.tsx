import { he } from "@/lib/i18n/he";
import { SubmitButton } from "@/components/ui";
import { signOut } from "../actions";

export function SignOutButton() {
  return (
    <form action={signOut}>
      <SubmitButton variant="secondary" pendingText={he.common.loading}>
        {he.auth.logout}
      </SubmitButton>
    </form>
  );
}
