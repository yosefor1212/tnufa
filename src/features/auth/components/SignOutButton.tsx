import { he } from "@/lib/i18n/he";
import { SubmitButton } from "@/components/ui";
import { signOut } from "../actions";

export function SignOutButton({ next, label }: { next?: string; label?: string }) {
  return (
    <form action={signOut}>
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <SubmitButton variant="secondary" pendingText={he.common.loading}>
        {label ?? he.auth.logout}
      </SubmitButton>
    </form>
  );
}
