/** Documents folder (stage 3 part 4). Pure. */
export const DOCUMENT_VISIBILITY = ["all", "editors"] as const;
export type DocumentVisibility = (typeof DOCUMENT_VISIBILITY)[number];

export const MAX_URL = 2000;

/**
 * A link a document may point to: http(s) only (never javascript: or data:), no spaces,
 * with a host. Returns the cleaned address, or null.
 */
export function parseDocumentUrl(raw: string): string | null {
  const value = raw.trim();
  if (!value || value.length > MAX_URL || /\s/.test(value)) return null;
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && url.hostname.includes(".")
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

export function parseVisibility(raw: string): DocumentVisibility {
  return DOCUMENT_VISIBILITY.find((v) => v === raw) ?? "all";
}
