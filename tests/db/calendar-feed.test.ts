import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let a: string;
let b: string;

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_calendar_feed");
  a = await createUser(db, "feed-a@example.com");
  b = await createUser(db, "feed-b@example.com");
});
afterAll(async () => db?.end());

describe("calendar feed links (0024)", () => {
  it("renewing replaces the link; only one works at a time", async () => {
    const first = await asUser(db, a, () => db.query("select public.renew_calendar_feed() as t"));
    const second = await asUser(db, a, () => db.query("select public.renew_calendar_feed() as t"));
    expect(first.rows[0].t).not.toBe(second.rows[0].t);
    const { rows } = await asUser(db, a, () =>
      db.query("select token from calendar_feeds where revoked_at is null"),
    );
    expect(rows).toEqual([{ token: second.rows[0].t }]);
  });

  it("nobody sees another user's link, or writes links directly", async () => {
    await asUser(db, b, () => db.query("select public.renew_calendar_feed()"));
    const { rowCount } = await asUser(db, b, () =>
      db.query("select 1 from calendar_feeds where user_id = $1", [a]),
    );
    expect(rowCount).toBe(0);
    await expect(
      asUser(db, b, () => db.query("insert into calendar_feeds (user_id) values ($1)", [b])),
    ).rejects.toThrow(/permission denied/);
    await expect(
      asUser(db, null, () => db.query("select public.renew_calendar_feed()")),
    ).rejects.toThrow(/permission denied/);
  });

  it("revoking turns the link off", async () => {
    await asUser(db, a, () => db.query("select public.revoke_calendar_feed()"));
    const { rowCount } = await asUser(db, a, () =>
      db.query("select 1 from calendar_feeds where revoked_at is null"),
    );
    expect(rowCount).toBe(0);
  });
});
