import "server-only";
import { createHash } from "node:crypto";

/**
 * 17ז: "שיתוף תנופה" links end with ?ref=<code>. The code is short and says nothing about the
 * person (a one-way hash of the account id), and it's the same every time, so no table is needed.
 * At signup it's only stored (in the new user's metadata), nothing is done with it yet.
 */
export const REF_PATTERN = /^[a-z0-9]{8}$/;

export function refCodeFor(userId: string): string {
  const hex = createHash("sha256").update(`tnufa-ref:${userId}`).digest("hex");
  return BigInt(`0x${hex.slice(0, 16)}`)
    .toString(36)
    .padStart(8, "0")
    .slice(-8);
}

/** A ref from the signup address, if it looks like one (anything else is ignored). */
export function cleanRef(raw: unknown): string | null {
  return typeof raw === "string" && REF_PATTERN.test(raw) ? raw : null;
}
