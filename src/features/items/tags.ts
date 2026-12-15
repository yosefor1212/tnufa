/** Item tags (12ג): short labels, at most 10 per item, each up to 30 characters. */
export const MAX_TAGS = 10;
export const MAX_TAG_LENGTH = 30;

/** One tag as stored: no "#", no commas, single spaces. */
export function normalizeTag(raw: string): string {
  return raw.replace(/[#,]/g, " ").replace(/\s+/g, " ").trim();
}

/** "אונליין, #משפחה, אונליין" → ["אונליין", "משפחה"]. */
export function parseTags(raw: string): { tags: string[] } | { error: "tooMany" | "tooLong" } {
  const tags: string[] = [];
  for (const part of raw.split(/[,،\n]/)) {
    const tag = normalizeTag(part);
    if (tag && !tags.includes(tag)) tags.push(tag);
  }
  if (tags.some((t) => t.length > MAX_TAG_LENGTH)) return { error: "tooLong" };
  if (tags.length > MAX_TAGS) return { error: "tooMany" };
  return { tags };
}

/** Every tag in use, most used first, then by name. */
export function allTags(lists: readonly (readonly string[] | undefined)[]): string[] {
  const count = new Map<string, number>();
  for (const list of lists) for (const t of list ?? []) count.set(t, (count.get(t) ?? 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "he")).map(([t]) => t);
}
