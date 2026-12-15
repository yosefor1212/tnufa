/**
 * 15ג: an incoming email as the webhook gets it. The mail provider (or a small worker in front of
 * it) posts JSON: { messageId, to, from, subject, text }. Pure: no network, no database.
 */
export type InboundEmail = {
  messageId: string;
  /** Every recipient address (to and cc), lower-case. */
  to: string[];
  subject: string;
  text: string;
};

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

/** The addresses in "Name <a@b>, c@d" or an array of them. */
function addresses(v: unknown): string[] {
  const list = Array.isArray(v) ? v : [v];
  return list
    .flatMap((x) => (typeof x === "string" ? x.split(",") : []))
    .map((x) => (x.match(/<([^>]+)>/)?.[1] ?? x).trim().toLowerCase())
    .filter((x) => /^[^\s@]+@[^\s@]+$/.test(x))
    .slice(0, 50);
}

export function parseInboundEmail(body: unknown): InboundEmail | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const b = body as Record<string, unknown>;
  const messageId = str(b.messageId ?? b.message_id ?? b.MessageID, 300).trim();
  const to = [...addresses(b.to ?? b.To), ...addresses(b.cc ?? b.Cc)];
  if (!messageId || !to.length) return null;
  return {
    messageId,
    to,
    subject: str(b.subject ?? b.Subject, 1000),
    text: str(b.text ?? b.TextBody ?? b["body-plain"], 20000),
  };
}

const TOKEN = /^[0-9a-f]{20}$/;

/** The personal token in "tasks+<token>@<domain>" (any name before the plus), at our domain only. */
export function tokenFromAddresses(to: string[], domain: string): string | null {
  const d = domain.trim().toLowerCase();
  for (const address of to) {
    const [local, host] = address.split("@");
    if (host !== d) continue;
    const token = local?.split("+")[1] ?? "";
    if (TOKEN.test(token)) return token;
  }
  return null;
}

const FORWARD_PREFIX = /^\s*((re|fw|fwd|הועבר|השב|תשובה)\s*:\s*)+/i;

/** The task's title: the subject without "Fwd:"/"Re:", or else the first line of the text. */
export function emailTaskTitle(email: Pick<InboundEmail, "subject" | "text">): string {
  const subject = email.subject.replace(FORWARD_PREFIX, "").replace(/\s+/g, " ").trim();
  const first = email.text
    .split("\n")
    .map((l) => l.trim())
    .find((l) => l && !l.startsWith(">"));
  return (subject || first || "").slice(0, 200);
}
