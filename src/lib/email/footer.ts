import { he } from "@/lib/i18n/he";

/** The personal unsubscribe link (no login), per channel. */
export function unsubscribeUrl(siteUrl: string, token: string, channel = "email"): string {
  return `${siteUrl}/unsubscribe?t=${encodeURIComponent(token)}&c=${channel}`;
}

/** The unsubscribe line every email ends with, as text and as HTML. Empty when there is no link. */
export function unsubscribeFooter(
  url: string | null | undefined,
  escape: (s: string) => string,
): { text: string; html: string } {
  if (!url) return { text: "", html: "" };
  const label = he.billing.unsubscribe.footer;
  return {
    text: `\n\n${label} ${url}`,
    html: `<p style="font-size:12px;color:#52615a;margin:16px 0 0">${escape(label)} <a href="${escape(url)}" style="color:#52615a">${escape(url)}</a></p>`,
  };
}
