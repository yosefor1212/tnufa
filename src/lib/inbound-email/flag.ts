/**
 * Email to task (15ג) is infrastructure only until turned on in Vercel:
 * INBOUND_EMAIL_ENABLED=true, INBOUND_EMAIL_DOMAIN (the domain whose mail reaches the provider)
 * and INBOUND_EMAIL_SECRET (signs every webhook call). While off, the webhook answers 503.
 */
export function inboundEmailEnabled(): boolean {
  return (
    process.env.INBOUND_EMAIL_ENABLED === "true" &&
    Boolean(process.env.INBOUND_EMAIL_DOMAIN) &&
    Boolean(process.env.INBOUND_EMAIL_SECRET)
  );
}

/** The personal address shown to the user. */
export function inboxAddress(
  token: string,
  domain = process.env.INBOUND_EMAIL_DOMAIN ?? "",
): string {
  return `tasks+${token}@${domain}`;
}
