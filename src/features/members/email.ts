import "server-only";
import { escapeHtml, sendEmail, type SendResult } from "@/lib/email";
import { he } from "@/lib/i18n/he";
import type { MemberRole } from "@/types/database";

/** Hebrew, right-to-left invitation email with one clear button. */
export function sendInviteEmail(input: {
  to: string;
  inviter: string;
  itemName: string;
  role: MemberRole;
  link: string;
}): Promise<SendResult> {
  const t = he.invite.email;
  const role = he.members.roles[input.role];
  const body = t.body(input.inviter, input.itemName, role);
  const html = `<!doctype html><html lang="he" dir="rtl"><body style="margin:0;background:#f8faf9;font-family:Arial,Helvetica,sans-serif;color:#14231c">
<div dir="rtl" style="max-width:480px;margin:24px auto;background:#fff;border-radius:16px;padding:28px;text-align:right">
<p style="font-size:20px;font-weight:bold;color:#0F3D2E;margin:0 0 16px">${escapeHtml(he.app.name)}</p>
<p style="font-size:16px;line-height:1.6;margin:0 0 24px">${escapeHtml(body)}</p>
<p style="margin:0 0 24px"><a href="${escapeHtml(input.link)}" style="display:inline-block;background:#16A34A;color:#fff;text-decoration:none;font-weight:bold;padding:12px 24px;border-radius:12px">${escapeHtml(t.button)}</a></p>
<p style="font-size:13px;color:#5b6b63;line-height:1.6;margin:0">${escapeHtml(t.footer)}<br><span dir="ltr">${escapeHtml(input.link)}</span></p>
</div></body></html>`;
  return sendEmail({
    to: input.to,
    subject: t.subject(input.itemName),
    text: `${body}\n\n${input.link}\n\n${t.footer}`,
    html,
  });
}
