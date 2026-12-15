import { escapeHtml, unsubscribeFooter, type Email } from "@/lib/email";
import { formatDate } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import type { ReviewData } from "./types";

/** The weekly summary email: Hebrew, right to left, with one link to the full review. */
export function buildWeeklyEmail(
  to: string,
  review: ReviewData,
  siteUrl: string,
  unsubscribe?: string | null,
): Email {
  const r = he.review;
  const foot = unsubscribeFooter(unsubscribe, escapeHtml);
  const link = `${siteUrl}/review`;
  const sections: [string, string[]][] = [
    [
      r.progressed,
      review.progressed.map(
        (p) => `${p.name}: ${r.progressLine(p.completed, p.stageMoves, p.goalUpdates)}`,
      ),
    ],
    [r.stuck, review.stuck.map((i) => i.name)],
    [r.neglected, review.neglected.map((i) => i.name)],
    [
      r.goals,
      review.goalsAtRisk.map(
        (g) =>
          `${g.name}: ${g.goal.text} (${r.goalDue} ${g.goal.dueOn ? formatDate(g.goal.dueOn) : ""})`,
      ),
    ],
  ];

  const text =
    [
      r.mail.intro,
      ...sections.map(([title, lines]) =>
        [`${title}:`, ...(lines.length ? lines.map((l) => `- ${l}`) : [`- ${r.mail.none}`])].join(
          "\n",
        ),
      ),
      `${r.mail.button}: ${link}`,
      r.mail.footer,
    ].join("\n\n") + foot.text;

  const htmlSections = sections
    .map(
      ([title, lines]) =>
        `<p style="font-size:16px;font-weight:bold;margin:20px 0 6px">${escapeHtml(title)}</p>` +
        (lines.length
          ? `<ul style="margin:0;padding:0 20px 0 0;line-height:1.7">${lines
              .map((l) => `<li>${escapeHtml(l)}</li>`)
              .join("")}</ul>`
          : `<p style="margin:0;color:#5b6b63">${escapeHtml(r.mail.none)}</p>`),
    )
    .join("");
  const html = `<!doctype html><html lang="he" dir="rtl"><body style="margin:0;background:#f8faf9;font-family:Arial,Helvetica,sans-serif;color:#14231c">
<div dir="rtl" style="max-width:520px;margin:24px auto;background:#fff;border-radius:16px;padding:28px;text-align:right">
<p style="font-size:20px;font-weight:bold;color:#0F3D2E;margin:0 0 8px">${escapeHtml(he.app.name)}</p>
<p style="font-size:16px;margin:0">${escapeHtml(r.mail.intro)}</p>
${htmlSections}
<p style="margin:28px 0 24px"><a href="${escapeHtml(link)}" style="display:inline-block;background:#16A34A;color:#fff;text-decoration:none;font-weight:bold;padding:12px 24px;border-radius:12px">${escapeHtml(r.mail.button)}</a></p>
<p style="font-size:13px;color:#5b6b63;line-height:1.6;margin:0">${escapeHtml(r.mail.footer)}</p>
${foot.html}
</div></body></html>`;
  return { to, subject: r.mail.subject, text, html };
}
