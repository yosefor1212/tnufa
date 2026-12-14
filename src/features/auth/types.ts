export type AuthFormState =
  | {
      error?: string;
      success?: string;
      /** Sign-in failed because the email isn't confirmed yet: offer to resend. */
      needsConfirmation?: boolean;
    }
  | undefined;
