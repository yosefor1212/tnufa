import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let user: string;

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_plans");
  user = await createUser(db, "plan@example.com");
});
afterAll(async () => db?.end());

describe("plans (0019)", () => {
  it("has the four plans with prices incl. VAT, everyone can read them", async () => {
    const { rows } = await asUser(db, user, () =>
      db.query(
        "select id, monthly_price_agorot, yearly_price_agorot, max_active_items, max_members from plans order by sort",
      ),
    );
    expect(rows).toEqual([
      {
        id: "free",
        monthly_price_agorot: 0,
        yearly_price_agorot: 0,
        max_active_items: 2,
        max_members: 1,
      },
      {
        id: "pro",
        monthly_price_agorot: 1490,
        yearly_price_agorot: 11900,
        max_active_items: null,
        max_members: 1,
      },
      {
        id: "family",
        monthly_price_agorot: 2490,
        yearly_price_agorot: 19900,
        max_active_items: null,
        max_members: 5,
      },
      {
        id: "founder",
        monthly_price_agorot: null,
        yearly_price_agorot: null,
        max_active_items: null,
        max_members: 5,
      },
    ]);
  });

  it("users can't change plans, or their own plan", async () => {
    await expect(
      asUser(db, user, () =>
        db.query("update plans set monthly_price_agorot = 0 where id = 'pro'"),
      ),
    ).rejects.toThrow(/permission denied/);
    await expect(
      asUser(db, user, () =>
        db.query("update profiles set plan = 'founder' where id = $1", [user]),
      ),
    ).rejects.toThrow(/permission denied/);
  });

  it("a profile's plan must exist; the founder query works by email", async () => {
    await expect(
      db.query("update profiles set plan = 'gold' where id = $1", [user]),
    ).rejects.toThrow(/profiles_plan_fkey/);
    const { rows } = await db.query(
      "update profiles set plan = 'founder' where lower(email) = lower('PLAN@example.com') returning plan",
    );
    expect(rows).toEqual([{ plan: "founder" }]);
  });
});
