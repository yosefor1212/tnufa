/**
 * Form results and input parsing shared by every form (server actions and client).
 * A validation error never clears what was typed: forms submit without React's automatic reset
 * (`useFormAction`), and errors point at their field (`fieldErrors`, keyed by the field's id).
 */
export type FieldErrors = Record<string, string>;

export type FormResult = {
  error?: string;
  success?: string;
  fieldErrors?: FieldErrors;
};

export function hasFieldErrors(result: FormResult | undefined | null): boolean {
  return Boolean(result?.fieldErrors && Object.keys(result.fieldErrors).length);
}

/** Only the errors that are set. */
export function fieldErrors(
  errors: Record<string, string | null | undefined | false>,
): FieldErrors {
  return Object.fromEntries(
    Object.entries(errors).filter((e): e is [string, string] => typeof e[1] === "string"),
  );
}

export type NumberParse =
  | { ok: true; value: number | null }
  /** Not a plain number. `suggestion` = the number found inside, e.g. 25 in "25 לידים". */
  | { ok: false; suggestion: number | null };

/**
 * "25", "2.5", "2,5", "1,000", " 25 " → numbers; "" → null. "25 לידים" → not a number, suggestion 25.
 */
export function parseNumberInput(raw: string): NumberParse {
  const value = raw.trim().replace(/\s+/g, "");
  if (!value) return { ok: true, value: null };
  let normalized: string | null = null;
  if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(value)) normalized = value.replace(/,/g, "");
  else if (/^-?\d+,\d+$/.test(value)) normalized = value.replace(",", ".");
  else if (/^-?\d+(\.\d+)?$/.test(value) || /^-?\.\d+$/.test(value)) normalized = value;
  if (normalized !== null) return { ok: true, value: Number(normalized) };
  return { ok: false, suggestion: numberInside(raw) };
}

/** The first number written inside a text ("25 לידים פוטנציאליים" → 25), or null. */
export function numberInside(raw: string): number | null {
  const match = raw.match(/-?\d+(?:[.,]\d+)?/);
  return match ? Number(match[0].replace(",", ".")) : null;
}
