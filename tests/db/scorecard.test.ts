import type { Client } from "pg";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let owner: string;
let viewer: string;
let itemId: string;

const q = async <R extends Record<string, unknown>>(sql: string, params: unknown[] = []) =>
  (await db.query<R>(sql, params)).rows;

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_scorecard");
  owner = await createUser(db, "owner@example.com");
  viewer = await createUser(db, "viewer@example.com");
  const [item] = await asUser(db, owner, () =>
    q<{ id: string }>(
      "insert into items (owner_id, name, type) values ($1, 'מיזם', 'idea') returning id",
      [owner],
    ),
  );
  itemId = item.id;
  await q("insert into item_members (item_id, user_id, role) values ($1, $2, 'viewer')", [
    itemId,
    viewer,
  ]);
});

afterAll(async () => {
  await db.end();
});

describe("scorecard (stage 8b)", () => {
  it("saving the scorecard stamps scored_at and logs one event with the total", async () => {
    await asUser(db, owner, () =>
      q(
        "update items set score_need=5, score_payer=4, score_cost=3, score_profit=4, score_edge=2, score_scale=5, score_independence=1 where id = $1",
        [itemId],
      ),
    );
    const [row] = await q<{ scored_at: Date | null; total: number }>(
      "select scored_at, item_score_total(items) as total from items where id = $1",
      [itemId],
    );
    expect(row.scored_at).not.toBeNull();
    expect(row.total).toBe(24);
    const events = await q<{ kind: string; to_value: string }>(
      "select kind, to_value from item_events where item_id = $1 and kind = 'score'",
      [itemId],
    );
    expect(events).toEqual([{ kind: "score", to_value: "24" }]);
  });

  it("other edits don't log a score event", async () => {
    await asUser(db, owner, () => q("update items set notes = 'x' where id = $1", [itemId]));
    const [{ n }] = await q<{ n: string }>(
      "select count(*) as n from item_events where item_id = $1 and kind = 'score'",
      [itemId],
    );
    expect(Number(n)).toBe(1);
  });

  it("rejects values outside 1–5; a viewer can't score", async () => {
    await expect(
      asUser(db, owner, () => q("update items set score_need = 6 where id = $1", [itemId])),
    ).rejects.toThrow(/items_scores_range/);
    const rows = await asUser(db, viewer, () =>
      q("update items set score_need = 1 where id = $1 returning id", [itemId]),
    );
    expect(rows).toHaveLength(0);
  });

  it("the migration can run twice", async () => {
    const sql = readFileSync("supabase/migrations/20261215000008_scorecard.sql", "utf8");
    await expect(db.query(sql)).resolves.toBeDefined();
  });
});
