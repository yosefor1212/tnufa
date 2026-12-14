import type { Client } from "pg";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let a: string;
let b: string;

const q = async <R extends Record<string, unknown>>(sql: string, params: unknown[] = []) =>
  (await db.query<R>(sql, params)).rows;

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_push");
  a = await createUser(db, "a@example.com");
  b = await createUser(db, "b@example.com");
});

afterAll(async () => {
  await db.end();
});

describe("push subscriptions (stage 8f)", () => {
  it("each person sees and deletes only their own devices", async () => {
    await asUser(db, a, () =>
      q(
        "insert into push_subscriptions (endpoint, p256dh, auth) values ('https://push.example/a', 'k', 's')",
      ),
    );
    expect(await asUser(db, a, () => q("select endpoint from push_subscriptions"))).toHaveLength(1);
    expect(await asUser(db, b, () => q("select endpoint from push_subscriptions"))).toHaveLength(0);
    const deleted = await asUser(db, b, () => q("delete from push_subscriptions returning id"));
    expect(deleted).toHaveLength(0);
  });

  it("can't subscribe in someone else's name", async () => {
    await expect(
      asUser(db, b, () =>
        q(
          "insert into push_subscriptions (user_id, endpoint, p256dh, auth) values ($1, 'https://push.example/x', 'k', 's')",
          [a],
        ),
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it("notification preferences default to on and are mine to change", async () => {
    await asUser(db, a, () => q("update profiles set push_morning = false where id = $1", [a]));
    const rows = await q<{ id: string; push_morning: boolean; push_overdue: boolean }>(
      "select id, push_morning, push_overdue from profiles order by email",
    );
    expect(rows.map((r) => [r.push_morning, r.push_overdue])).toEqual([
      [false, true],
      [true, true],
    ]);
  });

  it("running the migration again changes nothing", async () => {
    await q(readFileSync("supabase/migrations/20261215000012_push.sql", "utf8"));
    expect(await q("select id from push_subscriptions")).toHaveLength(1);
  });
});
