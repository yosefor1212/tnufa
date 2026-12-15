import { createHmac, timingSafeEqual } from "node:crypto";

/** HMAC-SHA256 of the raw body with the webhook secret, compared in constant time. */
export function verifyHmac(
  rawBody: string,
  signature: string | null,
  secret: string | undefined,
  encoding: "hex" | "base64",
): boolean {
  if (!secret || !signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody, "utf8").digest(encoding);
  const a = Buffer.from(expected);
  const b = Buffer.from(signature.trim());
  return a.length === b.length && timingSafeEqual(a, b);
}

export function signHmac(rawBody: string, secret: string, encoding: "hex" | "base64"): string {
  return createHmac("sha256", secret).update(rawBody, "utf8").digest(encoding);
}
