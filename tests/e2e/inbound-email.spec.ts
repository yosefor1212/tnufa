import { createHmac } from "node:crypto";
import { expect, test } from "@playwright/test";

/*
 * 15ג: the email-to-task webhook. Off on the live site until turned on (503). In the local stack
 * (scripts/local-stack/e2e.sh turns it on with a test secret): unsigned calls are refused, and an
 * address nobody has gets the same quiet answer as a real one. Task creation: tests/db/email-inbox.
 */
const URL = "/api/inbound/email";
const secret = process.env.INBOUND_EMAIL_SECRET;

test("inbound email webhook: off, or signed only", async ({ request }) => {
  const body = JSON.stringify({
    messageId: `<e2e-${Date.now()}@test>`,
    to: `tasks+${"0".repeat(20)}@in.local.test`,
    subject: "מחר ב-17:00 בדיקה",
  });
  const unsigned = await request.post(URL, {
    data: body,
    headers: { "content-type": "application/json" },
  });
  if (!secret) {
    expect(unsigned.status()).toBe(503);
    return;
  }
  expect(unsigned.status()).toBe(401);
  const signature = createHmac("sha256", secret).update(body, "utf8").digest("hex");
  const signed = await request.post(URL, {
    data: body,
    headers: { "content-type": "application/json", "x-tnufa-signature": signature },
  });
  expect(signed.status()).toBe(200);
  expect(await signed.json()).toEqual({ ok: true });
});
