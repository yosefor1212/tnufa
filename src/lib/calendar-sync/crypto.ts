import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

/**
 * Calendar refresh tokens are stored encrypted (AES-256-GCM) with CALENDAR_TOKEN_KEY,
 * so a database dump alone doesn't open anyone's calendar.
 */
function key(secret: string): Buffer {
  return createHash("sha256").update(secret, "utf8").digest();
}

export function encryptToken(plain: string, secret: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(secret), iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString("base64url")).join(".");
}

/** null when it was encrypted with another key or tampered with. */
export function decryptToken(sealed: string, secret: string): string | null {
  try {
    const [iv, tag, data] = sealed.split(".").map((p) => Buffer.from(p, "base64url"));
    const decipher = createDecipheriv("aes-256-gcm", key(secret), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}
