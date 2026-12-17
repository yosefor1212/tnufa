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

/** Uploaded files (migration 0043). The bucket is private; types that run in a browser are refused. */
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const BUCKET = "item-documents";

/** extension → the one content type we store it as. No svg, html or scripts. */
const FILE_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  txt: "text/plain",
  csv: "text/csv",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};
export const ACCEPT = Object.keys(FILE_TYPES)
  .map((e) => `.${e}`)
  .join(",");

export type FileCheck =
  | { ok: true; extension: string; mime: string; fileName: string }
  | { ok: false; reason: "empty" | "tooBig" | "type" };

/** Checks a file before an upload address is issued (and again when it is registered). */
export function checkFile(file: { name: string; size: number }): FileCheck {
  if (!Number.isFinite(file.size) || file.size <= 0) return { ok: false, reason: "empty" };
  if (file.size > MAX_FILE_BYTES) return { ok: false, reason: "tooBig" };
  const fileName = file.name
    .replace(/[\u0000-\u001f\\/]/g, "")
    .trim()
    .slice(0, 150);
  const extension = fileName.includes(".") ? fileName.split(".").pop()!.toLowerCase() : "";
  const mime = FILE_TYPES[extension];
  return mime ? { ok: true, extension, mime, fileName } : { ok: false, reason: "type" };
}

/** Where the file lives in the bucket: the item, then a fresh id. Ascii only, the shown name is stored apart. */
export function storagePathFor(itemId: string, documentId: string, extension: string): string {
  return `${itemId}/${documentId}.${extension}`;
}

/** A stored path must belong to this item and look exactly like storagePathFor made it. */
export function isOwnPath(path: string, itemId: string): boolean {
  return new RegExp(`^${itemId}/[0-9a-f-]{36}\\.[a-z0-9]{2,5}$`, "i").test(path);
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} בייט`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} ק״ב`;
  if (bytes >= 1024 ** 3) return `${Math.round((bytes / 1024 ** 3) * 10) / 10} ג״ב`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} מ״ב`;
}
