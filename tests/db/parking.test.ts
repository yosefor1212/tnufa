import type { Client } from "pg";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let owner: string;
let viewer: string;

const q = async <R extends Record<string, unknown>>(sql: string, params: unknown[] = []) =>
  (await db.query<R>(sql, params)).rows;

const newItem = async (name: string) => {
  const [item] = await asUser(db, owner, () =>
    q<{ id: string; parked: boolean }>(
      "insert into items (owner_id, name, type) values ($1, $2, 'idea') returning id, parked",
      [owner, name],
    ),
  );
  return item;
};
/** created_at is protected by a trigger: bypass triggers to simulate an older item. */
const backdate = async (itemId: string) => {
  await q("set session_replication_role = replica");
  await q("update items set created_at = now() - interval '8 days' where id = $1", [itemId]);
  await q("set session_replication_role = origin");
};
const unpark = (itemId: string, as = owner) =>
  asUser(db, as, () => q("update items set parked = false where id = $1 returning id", [itemId]));

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_parking");
  owner = await createUser(db, "owner@example.com");
  viewer = await createUser(db, "viewer@example.com");
});

afterAll(async () => {
  await db.end();
});

describe("parking (stage 8c)", () => {
  it("a new item starts parked, with the default settings", async () => {
    const item = await newItem("חדש");
    expect(item.parked).toBe(true);
    const [p] = await q<{
      parking_days: number;
      parking_score_unlock: boolean;
      active_limit: number;
    }>("select parking_days, parking_score_unlock, active_limit from profiles where id = $1", [
      owner,
    ]);
    expect(p).toEqual({ parking_days: 7, parking_score_unlock: true, active_limit: 3 });
  });

  it("can't be activated before the waiting period ends", async () => {
    const item = await newItem("מחכה");
    await expect(unpark(item.id)).rejects.toThrow(/parking_locked/);
  });

  it("a complete scorecard unlocks early (and only a complete one)", async () => {
    const item = await newItem("עם ציון");
    await asUser(db, owner, () =>
      q(
        "update items set score_need=3, score_payer=3, score_cost=3, score_profit=3, score_edge=3, score_scale=3 where id = $1",
        [item.id],
      ),
    );
    await expect(unpark(item.id)).rejects.toThrow(/parking_locked/);
    await asUser(db, owner, () =>
      q("update items set score_independence=3 where id = $1", [item.id]),
    );
    expect(await unpark(item.id)).toHaveLength(1);
  });

  it("with the score rule off, a scorecard doesn't help", async () => {
    await asUser(db, owner, () =>
      q("update profiles set parking_score_unlock = false where id = $1", [owner]),
    );
    const item = await newItem("בלי קיצור דרך");
    await asUser(db, owner, () =>
      q(
        "update items set score_need=3, score_payer=3, score_cost=3, score_profit=3, score_edge=3, score_scale=3, score_independence=3 where id = $1",
        [item.id],
      ),
    );
    await expect(unpark(item.id)).rejects.toThrow(/parking_locked/);
    await asUser(db, owner, () =>
      q("update profiles set parking_score_unlock = true where id = $1", [owner]),
    );
  });

  it("after the waiting period it can be activated, and park/unpark are logged", async () => {
    const item = await newItem("ותיק");
    await backdate(item.id);
    expect(await unpark(item.id)).toHaveLength(1);
    await asUser(db, owner, () => q("update items set parked = true where id = $1", [item.id]));
    const events = await q<{ kind: string }>(
      "select kind from item_events where item_id = $1 and kind in ('park','unpark') order by created_at, id",
      [item.id],
    );
    expect(events.map((e) => e.kind).sort()).toEqual(["park", "unpark"]);
  });

  it("parking_days = 0 lets an item be activated right away", async () => {
    await asUser(db, owner, () => q("update profiles set parking_days = 0 where id = $1", [owner]));
    const item = await newItem("מיד");
    expect(await unpark(item.id)).toHaveLength(1);
    await asUser(db, owner, () => q("update profiles set parking_days = 7 where id = $1", [owner]));
  });

  it("a viewer can't activate someone else's item", async () => {
    const item = await newItem("משותף");
    await backdate(item.id);
    await q("insert into item_members (item_id, user_id, role) values ($1, $2, 'viewer')", [
      item.id,
      viewer,
    ]);
    expect(await unpark(item.id, viewer)).toHaveLength(0);
  });

  it("settings out of range are refused", async () => {
    await expect(
      asUser(db, owner, () => q("update profiles set active_limit = 0 where id = $1", [owner])),
    ).rejects.toThrow(/profiles_parking_valid/);
    await expect(
      asUser(db, owner, () => q("update profiles set parking_days = 91 where id = $1", [owner])),
    ).rejects.toThrow(/profiles_parking_valid/);
  });

  it("running the migration again changes nothing", async () => {
    const before = await q("select id, parked from items order by id");
    await q(readFileSync("supabase/migrations/20261215000009_parking.sql", "utf8"));
    expect(await q("select id, parked from items order by id")).toEqual(before);
  });
});
