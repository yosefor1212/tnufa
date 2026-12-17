import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let free: string;
let paid: string;

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_ai_usage");
  free = await createUser(db, "ai-free@example.com");
  paid = await createUser(db, "ai-paid@example.com");
  await db.query("update profiles set plan = 'pro' where id = $1", [paid]);
});
afterAll(async () => db?.end());

const consume = async (user: string) =>
  (await asUser(db, user, () => db.query("select public.consume_ai_request() as left"))).rows[0]
    .left as number;

describe("AI assistant quota (0040)", () => {
  it("lets the free plan use 5 requests a month, then refuses without counting", async () => {
    const lefts: number[] = [];
    for (let i = 0; i < 7; i++) lefts.push(await consume(free));
    expect(lefts).toEqual([4, 3, 2, 1, 0, -1, -1]);
    const used = await db.query("select used from ai_usage where user_id = $1", [free]);
    expect(used.rows[0].used).toBe(5);
  });

  it("gives a paid plan a larger quota", async () => {
    expect(await consume(paid)).toBe(99);
  });

  it("shows me only my own usage and lets nobody write it directly", async () => {
    const mine = await asUser(db, paid, () => db.query("select user_id from ai_usage"));
    expect(mine.rows.map((r) => r.user_id)).toEqual([paid]);
    await expect(
      asUser(db, paid, () => db.query("update ai_usage set used = 0 where user_id = $1", [paid])),
    ).rejects.toThrow();
    await expect(
      asUser(db, paid, () =>
        db.query("insert into ai_usage (user_id, month, used) values ($1, '2030-01', 0)", [paid]),
      ),
    ).rejects.toThrow();
  });
});
