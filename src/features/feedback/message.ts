import type { FeedbackKind } from "./kinds";

const KIND_LABEL: Record<FeedbackKind, string> = {
  bug: "תקלה",
  idea: "רעיון לשיפור",
  question: "שאלה",
};

/** The phone notification the owner gets for a new message: its kind and the start of the text. Pure. */
export function feedbackPush(
  kind: FeedbackKind,
  message: string,
): { title: string; body: string; url: string; tag: string } {
  const flat = message.replace(/\s+/g, " ").trim();
  return {
    title: `משוב חדש בתנופה: ${KIND_LABEL[kind]}`,
    body: flat.length > 120 ? `${flat.slice(0, 119)}…` : flat,
    url: "/today",
    tag: "feedback",
  };
}
