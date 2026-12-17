import { MAX_ROWS, MAX_TITLE, type Draft } from "./parse";

/**
 * Stage 3: tasks from free text (a typed or dictated list, or a pasted ChatGPT conversation).
 * No AI: when the text has list lines ("-", "*", "•", "1.", "[ ]") only those become tasks (the
 * rest is prose around them); otherwise every short line is one task. Checked boxes ("[x]") are
 * history, like a "done" column in a file.
 */
const BULLET = /^\s*(?:[-*•▪◦●]|\d{1,3}[.)]|[א-ת][.)]|\[[ xX✓v]?\])\s+/;
const CHECKED = /^\s*(?:[-*•]\s*)?\[[xX✓v]\]\s*/;
const CHAT_LABEL =
  /^\s*(?:you said|chatgpt said|user|assistant|chatgpt|אתה אמרת|אמרת|chatgpt אמר|ChatGPT said)\s*[:：]?\s*$/i;
const HEADING = /^\s*#{1,6}\s/;
const DIVIDER = /^\s*(?:[-_*=]{3,}|\d+\s*\/\s*\d+)\s*$/;
/** A prose line longer than this is a paragraph, not a task. */
const MAX_PLAIN_LINE = 120;

function clean(line: string): string {
  return line
    .replace(BULLET, "")
    .replace(/^\[[ xX✓v]?\]\s*/, "")
    .replace(/\*\*|__|`/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[:：]$/, "")
    .slice(0, MAX_TITLE);
}

export function textToDrafts(text: string): Draft[] {
  const lines = text
    .split(/\r?\n/)
    .filter((l) => l.trim() && !HEADING.test(l) && !DIVIDER.test(l) && !CHAT_LABEL.test(l));
  const hasList = lines.some((l) => BULLET.test(l));
  const picked = hasList
    ? lines.filter((l) => BULLET.test(l))
    : lines.filter((l) => l.trim().length <= MAX_PLAIN_LINE);
  return picked
    .map((raw, i): Draft => ({
      line: i + 1,
      title: clean(raw),
      due: "",
      urgency: null,
      done: CHECKED.test(raw),
      problem: null,
    }))
    .filter((d) => d.title)
    .slice(0, MAX_ROWS);
}
