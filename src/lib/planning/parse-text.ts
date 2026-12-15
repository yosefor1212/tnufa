import { addDays, isLocalDate, parseLocal, weekdayOf, type LocalDate } from "@/lib/dates";
import type { TaskKind, TaskUrgency } from "@/types/database";

/**
 * Free-text quick add (12א): "מחר ב־17:00 לשלוח הצעה ל־NARA דחוף" →
 * day, hour, urgency, duration, kind and item, plus the title without them.
 * No AI: fixed Hebrew patterns. Pure, so the preview and the server agree.
 */
export type ParsedText = {
  title: string;
  scheduled_on: LocalDate | null;
  scheduled_at: string | null;
  urgency: TaskUrgency | null;
  duration_min: number | null;
  kind: TaskKind | null;
  itemId: string | null;
};

export type ParseOptions = {
  today: LocalDate;
  /** Items to recognize by name (the longest name that appears wins). */
  items?: readonly { id: string; name: string }[];
};

// Hebrew has no \b in JS regexes: a "word" ends at a space, punctuation or the text's edge.
const START = String.raw`(?<=^|[\s,.;:!?()"'])`;
const END = String.raw`(?=$|[\s,.;:!?()"'])`;
/** Optional one-letter prefix (ב/ל/ו) with or without a hyphen or maqaf. */
const PREFIX = String.raw`(?:[בלו][-־]?)?`;
const HYPHEN = String.raw`[-־]?`;

const WEEKDAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];

type Rule = {
  re: RegExp;
  apply: (m: RegExpExecArray, out: ParsedText, today: LocalDate) => boolean;
};

const word = (body: string) => new RegExp(`${START}${body}${END}`, "u");

const URGENCY: [RegExp, TaskUrgency][] = [
  [word(`${PREFIX}(?:דחוף|דחופה|בדחיפות)`), "urgent"],
  [word(`(?:בינוני|בינונית)`), "medium"],
  [word(`(?:כללי|כללית)`), "general"],
];

const EVENING = String.raw`(?:\s+(בבוקר|בצהריים|אחה"צ|אחה״צ|אחר\s+הצהריים|בערב|בלילה))?`;

function hourOf(h: number, part: string | undefined): number {
  if (!part || part === "בבוקר") return h === 12 && part === "בבוקר" ? 0 : h;
  if (part === "בצהריים") return h < 5 ? h + 12 : h;
  return h < 12 ? h + 12 : h;
}

function time(h: number, m: number): string | null {
  if (h > 23 || m > 59) return null;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Day/month without a year: this year, or next year once the date has passed. */
function dayMonth(d: number, mo: number, y: number | null, today: LocalDate): LocalDate | null {
  const year = y === null ? parseLocal(today).y : y < 100 ? 2000 + y : y;
  const pick = (yy: number) => `${yy}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  let date = pick(year);
  if (!isLocalDate(date)) return null;
  if (y === null && date < today) date = pick(year + 1);
  return isLocalDate(date) ? date : null;
}

const DURATION_WORDS: Record<string, number> = {
  "רבע שעה": 15,
  "חצי שעה": 30,
  "שעה וחצי": 90,
  "שעה ורבע": 75,
  שעתיים: 120,
  "שעתיים וחצי": 150,
  שעה: 60,
};

const RULES: Rule[] = [
  // Kind: "תזכורת:" at the start is dropped from the title; "פגישה" stays in it.
  {
    re: new RegExp(`^\\s*תזכורת${END}:?`, "u"),
    apply: (_m, out) => (out.kind ? false : ((out.kind = "reminder"), true)),
  },
  // Time: "ב־17:00", "בשעה 17", "בשעה 5 בערב", "17:30".
  {
    re: new RegExp(`${START}(?:בשעה\\s+|ב${HYPHEN})?(\\d{1,2}):(\\d{2})${EVENING}${END}`, "u"),
    apply: (m, out) => setTime(out, Number(m[1]), Number(m[2]), m[3]),
  },
  {
    re: new RegExp(`${START}בשעה\\s+(\\d{1,2})${EVENING}${END}`, "u"),
    apply: (m, out) => setTime(out, Number(m[1]), 0, m[2]),
  },
  // Duration: "למשך 45 דקות", "45 דק'", "2 שעות", "חצי שעה".
  {
    re: new RegExp(`${START}(?:למשך\\s+)?(\\d{1,3})\\s*(?:דקות|דק'|דק׳|דק)${END}`, "u"),
    apply: (m, out) => setDuration(out, Number(m[1])),
  },
  {
    re: new RegExp(`${START}(?:למשך\\s+)?(\\d{1,2}(?:\\.5)?)\\s+שעות${END}`, "u"),
    apply: (m, out) => setDuration(out, Math.round(Number(m[1]) * 60)),
  },
  {
    re: new RegExp(
      `${START}(?:למשך\\s+)(${Object.keys(DURATION_WORDS)
        .sort((a, b) => b.length - a.length)
        .join("|")})${END}`,
      "u",
    ),
    apply: (m, out) => setDuration(out, DURATION_WORDS[m[1]]),
  },
  {
    re: new RegExp(
      `${START}(${Object.keys(DURATION_WORDS)
        .filter((k) => k !== "שעה")
        .sort((a, b) => b.length - a.length)
        .join("|")})${END}`,
      "u",
    ),
    apply: (m, out) => setDuration(out, DURATION_WORDS[m[1]]),
  },
  // Day: dates first ("ב־15.12", "15/12/2026"), then words.
  {
    re: new RegExp(
      `${START}(?:ב${HYPHEN})?(\\d{1,2})[./](\\d{1,2})(?:[./](\\d{2}|\\d{4}))?${END}`,
      "u",
    ),
    apply: (m, out, today) =>
      setDay(out, dayMonth(Number(m[1]), Number(m[2]), m[3] ? Number(m[3]) : null, today)),
  },
  {
    re: new RegExp(`${START}${PREFIX}מחרתיים${END}`, "u"),
    apply: (_m, out, today) => setDay(out, addDays(today, 2)),
  },
  {
    re: new RegExp(`${START}${PREFIX}מחר${END}`, "u"),
    apply: (_m, out, today) => setDay(out, addDays(today, 1)),
  },
  {
    re: new RegExp(`${START}(?:עוד\\s+היום|היום)${END}`, "u"),
    apply: (_m, out, today) => setDay(out, today),
  },
  {
    re: new RegExp(`${START}(?:בעוד|עוד)\\s+(\\d{1,2})\\s+ימים${END}`, "u"),
    apply: (m, out, today) => setDay(out, addDays(today, Number(m[1]))),
  },
  {
    re: new RegExp(`${START}(?:בעוד|עוד)\\s+שבוע${END}`, "u"),
    apply: (_m, out, today) => setDay(out, addDays(today, 7)),
  },
  {
    re: new RegExp(`${START}(?:ב${HYPHEN})?יום\\s+(${WEEKDAYS.join("|")})(?:\\s+הבא)?${END}`, "u"),
    apply: (m, out, today) => {
      const target = WEEKDAYS.indexOf(m[1]);
      const ahead = (target - weekdayOf(today) + 7) % 7 || 7;
      return setDay(out, addDays(today, ahead));
    },
  },
  // A bare hour (17א): "ב־10", "ב-10", "ב10", "ב־5 בערב". After the dates, so "ב־15.12" stays a date;
  // not before a unit ("ב־10 דקות", "ב־3 ימים").
  {
    re: new RegExp(
      `${START}ב${HYPHEN}(\\d{1,2})(?![./:]\\d)(?!\\s*(?:דקות|דק'|דק׳|דק|שעות|ימים|שבועות|חודשים)${END})${EVENING}${END}`,
      "u",
    ),
    apply: (m, out) => {
      const h = Number(m[1]);
      if (h < 1 || h > 24) return false;
      return setTime(out, h === 24 ? 0 : h, 0, m[2]);
    },
  },
];

function setTime(out: ParsedText, h: number, m: number, part: string | undefined): boolean {
  if (out.scheduled_at) return false;
  const t = time(hourOf(h, part?.replace(/\s+/g, " ").replace("אחר הצהריים", 'אחה"צ')), m);
  if (!t) return false;
  out.scheduled_at = t;
  return true;
}

function setDuration(out: ParsedText, minutes: number | undefined): boolean {
  if (out.duration_min || !minutes || minutes < 5 || minutes > 600) return false;
  out.duration_min = minutes;
  return true;
}

function setDay(out: ParsedText, date: LocalDate | null): boolean {
  if (out.scheduled_on || !date) return false;
  out.scheduled_on = date;
  return true;
}

/** Removes the matched words, leaving one space and no dangling punctuation. */
function cut(text: string, m: RegExpExecArray): string {
  return `${text.slice(0, m.index)} ${text.slice(m.index + m[0].length)}`;
}

function tidy(text: string): string {
  return text
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/([,;:])(?=[,;:]|\s*$)/g, "")
    .replace(/\s+/g, " ")
    .replace(/^[\s,.;:\-־]+|[\s,;:\-־]+$/g, "")
    .trim();
}

function findItem(text: string, items: ParseOptions["items"]): string | null {
  if (!items?.length) return null;
  const lower = text.toLocaleLowerCase("he");
  const found = [...items]
    .filter((i) => i.name.trim().length >= 2)
    .sort((a, b) => b.name.length - a.name.length)
    .find((i) => {
      const name = i.name
        .trim()
        .toLocaleLowerCase("he")
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return new RegExp(`${START}${PREFIX}${name}${END}`, "u").test(lower);
    });
  return found?.id ?? null;
}

export function parseTaskText(raw: string, options: ParseOptions): ParsedText {
  const out: ParsedText = {
    title: raw.trim(),
    scheduled_on: null,
    scheduled_at: null,
    urgency: null,
    duration_min: null,
    kind: null,
    itemId: findItem(raw, options.items),
  };
  let text = ` ${raw} `;
  for (const rule of RULES) {
    const m = rule.re.exec(text);
    if (m && rule.apply(m, out, options.today)) text = cut(text, m);
  }
  for (const [re, level] of URGENCY) {
    const m = re.exec(text);
    if (m && !out.urgency) {
      out.urgency = level;
      text = cut(text, m);
    }
  }
  if (!out.kind && /^\s*ל?פגיש(?:ה|ת)(?:\s|:|$)/u.test(raw)) out.kind = "meeting";
  // An hour without a day means today.
  if (out.scheduled_at && !out.scheduled_on) out.scheduled_on = options.today;
  const title = tidy(text);
  out.title = title || raw.trim();
  return out;
}

/** Whether anything besides the title was recognized. */
export function hasParsedFields(p: ParsedText): boolean {
  return Boolean(
    p.scheduled_on || p.scheduled_at || p.urgency || p.duration_min || p.kind || p.itemId,
  );
}
