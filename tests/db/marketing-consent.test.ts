import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
const WORDING =
  "אני מסכים/ה לקבל מתנופה עדכונים ופרסומות במייל, בוואטסאפ וב-SMS, ומקבל/ת חודש מלא חינם. אפשר להסיר בכל רגע.";

async function signUp(email: string, meta: Record<string, unknown>, confirmed = false) {
  const res = await db.query<{ id: string }>(
    "insert into auth.users (email, raw_user_meta_data, email_confirmed_at) values ($1, $2, $3) returning id",
    [email, JSON.stringify(meta), confirmed ? new Date() : null],
  );
  return res.rows[0].id;
}
async function profile(id: string) {
  const { rows } = await db.query(
    "select phone, marketing_email, marketing_whatsapp, marketing_sms, trial_ends_at, unsubscribe_token from profiles where id = $1",
    [id],
  );
  return rows[0];
}

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_consent");
});
afterAll(async () => db?.end());

describe("marketing consent and free month (0020)", () => {
  it("without the checkbox: no channels, no trial, nothing logged", async () => {
    const id = await createUser(db, "plain@example.com");
    await db.query("update auth.users set email_confirmed_at = now() where id = $1", [id]);
    const p = await profile(id);
    expect(p.marketing_email).toBe(false);
    expect(p.trial_ends_at).toBeNull();
    const { rowCount } = await db.query("select 1 from marketing_consents where user_id = $1", [
      id,
    ]);
    expect(rowCount).toBe(0);
  });

  it("with the checkbox: consent saved with wording and version; trial only after email verification", async () => {
    const id = await signUp("opt@example.com", {
      display_name: "דנה",
      marketing_opt_in: "true",
      phone: "050-123 4567",
      consent_wording: WORDING,
      consent_version: "signup-v1",
    });
    let p = await profile(id);
    expect(p).toMatchObject({
      phone: "0501234567",
      marketing_email: true,
      marketing_whatsapp: true,
      marketing_sms: true,
    });
    expect(p.trial_ends_at).toBeNull();
    const { rows } = await db.query(
      "select action, channels, wording, version, source from marketing_consents where user_id = $1",
      [id],
    );
    expect(rows).toEqual([
      {
        action: "grant",
        channels: ["email", "whatsapp", "sms"],
        wording: WORDING,
        version: "signup-v1",
        source: "signup",
      },
    ]);

    await db.query("update auth.users set email_confirmed_at = now() where id = $1", [id]);
    p = await profile(id);
    const days = (new Date(p.trial_ends_at).getTime() - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(29.9);
    expect(days).toBeLessThan(30.1);
  });

  it("Google sign-in (already verified) gets the trial at once; a bad phone is dropped", async () => {
    const id = await signUp(
      "google@example.com",
      {
        marketing_opt_in: "true",
        phone: "abc",
        consent_wording: WORDING,
        consent_version: "signup-v1",
      },
      true,
    );
    const p = await profile(id);
    expect(p.trial_ends_at).not.toBeNull();
    expect(p.phone).toBeNull();
  });

  it("unsubscribing a channel in settings is logged and doesn't cancel the trial", async () => {
    const id = await signUp(
      "settings@example.com",
      { marketing_opt_in: "true", consent_wording: WORDING, consent_version: "signup-v1" },
      true,
    );
    const before = (await profile(id)).trial_ends_at;
    await asUser(db, id, () =>
      db.query("update profiles set marketing_whatsapp = false where id = $1", [id]),
    );
    const p = await profile(id);
    expect(p.marketing_whatsapp).toBe(false);
    expect(p.marketing_email).toBe(true);
    expect(p.trial_ends_at).toEqual(before);
    const { rows } = await asUser(db, id, () =>
      db.query(
        "select action, channels, source from marketing_consents where user_id = $1 order by created_at, action desc",
        [id],
      ),
    );
    expect(rows).toContainEqual({ action: "withdraw", channels: ["whatsapp"], source: "settings" });
  });

  it("users can't give themselves a trial or read others' consents", async () => {
    const a = await createUser(db, "a-consent@example.com");
    const b = await signUp(
      "b-consent@example.com",
      { marketing_opt_in: "true", consent_wording: WORDING },
      true,
    );
    await expect(
      asUser(db, a, () =>
        db.query("update profiles set trial_ends_at = now() + interval '1 year' where id = $1", [
          a,
        ]),
      ),
    ).rejects.toThrow(/permission denied/);
    const { rowCount } = await asUser(db, a, () =>
      db.query("select 1 from marketing_consents where user_id = $1", [b]),
    );
    expect(rowCount).toBe(0);
    await expect(
      asUser(db, a, () => db.query("select public.grant_signup_trial($1)", [a])),
    ).rejects.toThrow(/permission denied/);
  });

  it("unsubscribe link works without login, per channel, and a wrong token does nothing", async () => {
    const id = await signUp(
      "link@example.com",
      { marketing_opt_in: "true", consent_wording: WORDING, consent_version: "signup-v1" },
      true,
    );
    const { unsubscribe_token: token, trial_ends_at: trial } = await profile(id);
    const ok = await asUser(db, null, () =>
      db.query("select public.unsubscribe_marketing($1, 'email') as ok", [token]),
    );
    expect(ok.rows[0].ok).toBe(true);
    const p = await profile(id);
    expect(p.marketing_email).toBe(false);
    expect(p.marketing_sms).toBe(true);
    expect(p.trial_ends_at).toEqual(trial);
    const { rows } = await db.query(
      "select source from marketing_consents where user_id = $1 and action = 'withdraw'",
      [id],
    );
    expect(rows).toEqual([{ source: "unsubscribe_link" }]);
    const bad = await asUser(db, null, () =>
      db.query("select public.unsubscribe_marketing(gen_random_uuid(), 'sms') as ok"),
    );
    expect(bad.rows[0].ok).toBe(false);
    const badChannel = await asUser(db, null, () =>
      db.query("select public.unsubscribe_marketing($1, 'fax') as ok", [token]),
    );
    expect(badChannel.rows[0].ok).toBe(false);
  });
});
