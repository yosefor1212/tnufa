import type { FormResult } from "@/lib/forms";

export type AuthFormState =
  | (FormResult & {
      /** Sign-in failed because the email isn't confirmed yet: offer to resend. */
      needsConfirmation?: boolean;
    })
  | undefined;
