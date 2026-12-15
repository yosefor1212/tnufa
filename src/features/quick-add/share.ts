/**
 * 15ב: what another app shared (PWA Share Target: title, text, url) as a name and details.
 * Many apps put the link inside the text; it's pulled out so the name stays readable. Pure.
 */
export const SHARE_NAME_MAX = 120;
export const SHARE_DETAILS_MAX = 2000;

const URL_RE = /https?:\/\/[^\s<>"]+/i;

type Params = Record<string, string | string[] | undefined>;
const one = (p: Params, key: string) => {
  const v = p[key];
  return (typeof v === "string" ? v : "").replace(/\s+\n/g, "\n").trim().slice(0, 4000);
};

export type Shared = { name: string; details: string; url: string | null };

export function parseShared(params: Params): Shared | null {
  const title = one(params, "title");
  let text = one(params, "text");
  let url = one(params, "url") || null;
  if (url && !/^https?:\/\//i.test(url)) url = null;
  if (!url) {
    const found = text.match(URL_RE)?.[0] ?? null;
    if (found) {
      url = found;
      text = text.replace(found, "").trim();
    }
  } else if (text.includes(url)) text = text.replace(url, "").trim();
  if (!title && !text && !url) return null;

  const firstLine = text.split("\n")[0]?.trim() ?? "";
  const nameSource = title || firstLine || (url ? hostOf(url) : "");
  const name = cut(nameSource, SHARE_NAME_MAX);
  const rest = title ? text : text.split("\n").slice(1).join("\n").trim();
  // A first line too long for the name stays whole in the details.
  const fullFirst = !title && firstLine.length > SHARE_NAME_MAX ? firstLine : "";
  const details = [fullFirst, rest, url ?? ""]
    .filter(Boolean)
    .join("\n")
    .slice(0, SHARE_DETAILS_MAX);
  return { name, details, url };
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function cut(s: string, max: number): string {
  return s.length <= max ? s : `${s.slice(0, max - 1).trimEnd()}…`;
}

/** A task has no details field: the link goes at the end of its title, if it fits. */
export function taskTitle(name: string, url: string | null, max = 200): string {
  const base = name.trim().slice(0, max);
  return url && base.length + url.length + 1 <= max && !base.includes(url)
    ? `${base} ${url}`
    : base;
}
