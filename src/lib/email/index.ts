import "server-only";
import nodemailer from "nodemailer";

/**
 * Sends app emails (currently: item invitations) through SMTP.
 * Settings come from env: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM.
 * The same SMTP account can be set in Supabase (Auth → SMTP) for sign-up emails.
 * Without settings nothing is sent, and callers fall back to a copyable link.
 */
export type SendResult = "sent" | "not_configured" | "failed";

export type Email = { to: string; subject: string; text: string; html: string };

function smtpConfig() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.EMAIL_FROM ?? user;
  if (!host || !user || !pass || !from) return null;
  const port = Number(process.env.SMTP_PORT ?? 587);
  return { host, port, user, pass, from };
}

export function isEmailConfigured(): boolean {
  return smtpConfig() !== null;
}

export async function sendEmail(email: Email): Promise<SendResult> {
  const config = smtpConfig();
  if (!config) return "not_configured";
  try {
    const transport = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.port === 465,
      auth: { user: config.user, pass: config.pass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
    await transport.sendMail({ from: config.from, ...email });
    return "sent";
  } catch (error) {
    console.error("sendEmail failed", error instanceof Error ? error.message : error);
    return "failed";
  }
}

/** Escapes text for use inside an HTML email. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export { unsubscribeFooter, unsubscribeUrl } from "./footer";
