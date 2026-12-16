import { isLocalDate, type LocalDate } from "@/lib/dates";

/**
 * Importing tasks from a file (stage 1 part 3). Pure: no database, no clock, no file access.
 * CSV / JSON / Excel all become a table of cells; the first row names the columns; each other row
 * becomes a draft task that the user previews, edits and approves before anything is saved.
 */
export type Cell = string | number | boolean | Date | null | undefined;
export type Table = Cell[][];

export const MAX_ROWS = 500;
export const MAX_TITLE = 200;

export type Urgency = "urgent" | "medium" | "general";

export type Draft = {
  /** The row's number in the file (the header is row 1). */
  line: number;
  title: string;
  /** YYYY-MM-DD, or "" when the file had none. */
  due: string;
  urgency: Urgency | null;
  /** The file says it was already done: history, not imported as work (and never counted as done). */
  done: boolean;
  /** Something in the row could not be read (shown next to it). */
  problem: "date" | null;
};

export type DraftState = "new" | "duplicate" | "historical" | "empty" | "invalid";

/** CSV with quotes, "" escapes, a BOM, and , ; or tab as the separator (guessed from the first line). */
export function parseCsv(input: string): Table {
  const text = input.replace(/^\uFEFF/, "");
  const firstLine = text.split(/\r?\n/, 1)[0] ?? "";
  const count = (c: string) => firstLine.split(c).length - 1;
  const delimiter = [",", ";", "\t"].reduce((best, c) => (count(c) > count(best) ? c : best), ",");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      cell = "";
      rows.push(row);
      row = [];
    } else cell += ch;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

/** JSON: a list of objects, or an object that holds one (e.g. { "tasks": [...] }). Null when it is neither. */
export function parseJson(input: string): Table | null {
  let data: unknown;
  try {
    data = JSON.parse(input.replace(/^\uFEFF/, ""));
  } catch {
    return null;
  }
  const list = Array.isArray(data)
    ? data
    : data && typeof data === "object"
      ? Object.values(data).find((v): v is unknown[] => Array.isArray(v))
      : undefined;
  if (!list) return null;
  const objects = list.filter(
    (x): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x),
  );
  if (!objects.length) return null;
  const keys = [...new Set(objects.flatMap((o) => Object.keys(o)))];
  const plain = (v: unknown): Cell =>
    typeof v === "string" || typeof v === "number" || typeof v === "boolean" ? v : null;
  return [keys, ...objects.map((o) => keys.map((k) => plain(o[k])))];
}

const norm = (s: unknown) =>
  String(s ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s_\-"׳״'`]+/g, "");

const ALIASES = {
  title: ["title", "task", "name", "משימה", "שם", "שםהמשימה", "כותרת", "תיאור"],
  due: [
    "due",
    "duedate",
    "dueon",
    "date",
    "deadline",
    "תאריך",
    "תאריךיעד",
    "יעד",
    "לביצוערדי",
    "דדליין",
  ],
  urgency: ["urgency", "priority", "דחיפות", "עדיפות"],
  done: ["done", "status", "completed", "סטטוס", "מצב", "בוצע", "הושלם", "הושלמה"],
} as const;

type Column = keyof typeof ALIASES;

/** Which column holds what, by the header names (Hebrew or English). */
export function mapColumns(header: Cell[]): Partial<Record<Column, number>> {
  const result: Partial<Record<Column, number>> = {};
  header.forEach((h, i) => {
    const key = norm(h);
    for (const column of Object.keys(ALIASES) as Column[]) {
      if (result[column] === undefined && (ALIASES[column] as readonly string[]).includes(key)) {
        result[column] = i;
      }
    }
  });
  return result;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** A date cell: a Date (Excel), 2026-12-31, 31.12.2026, 31/12/26. null = not a date. */
export function cellToDate(cell: Cell): LocalDate | null {
  if (cell instanceof Date) {
    return Number.isNaN(cell.getTime()) ? null : cell.toISOString().slice(0, 10);
  }
  const text = String(cell ?? "").trim();
  if (!text) return null;
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ].*)?$/.exec(text);
  const local = /^(\d{1,2})[./-](\d{1,2})[./-](\d{2}|\d{4})$/.exec(text);
  let y: number, m: number, d: number;
  if (iso) [y, m, d] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
  else if (local) {
    [d, m] = [Number(local[1]), Number(local[2])];
    y = Number(local[3]);
    if (y < 100) y += 2000;
  } else return null;
  const date = `${y}-${pad(m)}-${pad(d)}`;
  return isLocalDate(date) ? date : null;
}

const URGENCY: Record<string, Urgency> = {
  urgent: "urgent",
  high: "urgent",
  דחוף: "urgent",
  גבוהה: "urgent",
  medium: "medium",
  בינוני: "medium",
  בינונית: "medium",
  general: "general",
  low: "general",
  כללי: "general",
  נמוכה: "general",
};

const DONE = new Set(["done", "complete", "completed", "true", "yes", "1", "v", "x", "✓", "✔"]);
const DONE_HE = new Set(["בוצע", "בוצעה", "הושלם", "הושלמה", "כן", "סגור", "סגורה", "גמור"]);

function isDone(cell: Cell): boolean {
  if (cell === true) return true;
  const key = norm(cell);
  return DONE.has(key) || DONE_HE.has(key);
}

/** The table as draft tasks (no header = nothing). Stops at MAX_ROWS rows. */
export function tableToDrafts(table: Table): { drafts: Draft[]; hasTitleColumn: boolean } {
  const [header, ...body] = table;
  if (!header) return { drafts: [], hasTitleColumn: false };
  const cols = mapColumns(header);
  // No column called "title": a one-column file is just a list of titles.
  const titleAt = cols.title ?? (header.length === 1 ? 0 : undefined);
  if (titleAt === undefined) return { drafts: [], hasTitleColumn: false };
  const rows = header.length === 1 && cols.title === undefined ? [header, ...body] : body;
  const offset = header.length === 1 && cols.title === undefined ? 1 : 2;
  const drafts = rows.slice(0, MAX_ROWS).map((row, i): Draft => {
    const dueCell = cols.due === undefined ? null : row[cols.due];
    const due = cellToDate(dueCell);
    const rawDue = String(dueCell ?? "").trim();
    return {
      line: i + offset,
      title: String(row[titleAt] ?? "")
        .trim()
        .slice(0, MAX_TITLE),
      due: due ?? "",
      urgency: URGENCY[norm(cols.urgency === undefined ? "" : row[cols.urgency])] ?? null,
      done: cols.done === undefined ? false : isDone(row[cols.done]),
      problem: rawDue && !due ? "date" : null,
    };
  });
  return { drafts, hasTitleColumn: true };
}

/** For comparing titles: spaces and case don't make a task different. */
export const titleKey = (title: string) => title.trim().replace(/\s+/g, " ").toLowerCase();

/**
 * What would happen to each draft: imported ("new"), skipped because the item (or an earlier row of
 * the file) already has that title ("duplicate"), skipped because the file says it was done
 * ("historical", when asked), or has nothing to import ("empty").
 */
export function classify(
  drafts: readonly Draft[],
  existingTitles: readonly string[],
  skipHistorical: boolean,
): DraftState[] {
  const seen = new Set(existingTitles.map(titleKey));
  return drafts.map((d): DraftState => {
    if (!d.title) return "empty";
    if (d.problem) return "invalid";
    if (skipHistorical && d.done) return "historical";
    const key = titleKey(d.title);
    if (seen.has(key)) return "duplicate";
    seen.add(key);
    return "new";
  });
}
