import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let owner: string;
let editor: string;
let viewer: string;
let itemId: string;

const q = async <R extends Record<string, unknown>>(sql: string, params: unknown[] = []) =>
  (await db.query<R>(sql, params)).rows;

const lastEvent = async () =>
  (
    await q<{ kind: string; from_value: string | null; to_value: string | null; user_id: string }>(
      "select kind, from_value, to_value, user_id from item_events where item_id = $1 order by created_at desc, id desc limit 1",
      [itemId],
    )
  )[0];

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_goals");
  owner = await createUser(db, "owner@example.com");
  editor = await createUser(db, "editor@example.com");
  viewer = await createUser(db, "viewer@example.com");
  const [item] = await asUser(db, owner, () =>
    q<{ id: string }>(
      "insert into items (owner_id, name, type) values ($1, 'מיזם', 'idea') returning id",
      [owner],
    ),
  );
  itemId = item.id;
  await q(
    "insert into item_members (item_id, user_id, role) values ($1, $2, 'editor'), ($1, $3, 'viewer')",
    [itemId, editor, viewer],
  );
});

afterAll(async () => {
  await db.end();
});

describe("goals and due dates (stage 8a)", () => {
  it("an editor sets a goal; it is logged", async () => {
    const rows = await asUser(db, editor, () =>
      q(
        "update items set goal_text = '10 לקוחות', goal_target = 10, goal_current = 0, goal_unit = 'לקוחות', goal_due_on = '2027-03-01' where id = $1 returning id",
        [itemId],
      ),
    );
    expect(rows).toHaveLength(1);
    expect(await lastEvent()).toMatchObject({
      kind: "goal",
      to_value: "10 לקוחות",
      user_id: editor,
    });
  });

  it("a progress update is logged with from/to", async () => {
    await asUser(db, owner, () => q("update items set goal_current = 4 where id = $1", [itemId]));
    expect(await lastEvent()).toMatchObject({
      kind: "goal_progress",
      from_value: "0",
      to_value: "4",
    });
  });

  it("a viewer cannot change the goal", async () => {
    const rows = await asUser(db, viewer, () =>
      q("update items set goal_current = 9 where id = $1 returning id", [itemId]),
    );
    expect(rows).toHaveLength(0);
  });

  it("rejects a non-positive target or negative progress", async () => {
    await expect(
      asUser(db, owner, () => q("update items set goal_target = 0 where id = $1", [itemId])),
    ).rejects.toThrow(/items_goal_valid/);
    await expect(
      asUser(db, owner, () => q("update items set goal_current = -1 where id = $1", [itemId])),
    ).rejects.toThrow(/items_goal_valid/);
  });

  it("a task due date is saved and its change logged", async () => {
    const [t] = await asUser(db, editor, () =>
      q<{ id: string }>(
        "insert into tasks (item_id, title, due_on) values ($1, 'לבנות אתר', '2026-12-20') returning id",
        [itemId],
      ),
    );
    await asUser(db, editor, () =>
      q("update tasks set due_on = '2026-12-24' where id = $1", [t.id]),
    );
    expect(await lastEvent()).toMatchObject({
      kind: "task_due",
      from_value: "2026-12-20",
      to_value: "2026-12-24",
    });
  });

  it("the migration can run twice (if not exists)", async () => {
    const { readFileSync } = await import("node:fs");
    const sql = readFileSync("supabase/migrations/20261215000007_goals_and_due_dates.sql", "utf8");
    await expect(db.query(sql)).resolves.toBeDefined();
  });
  it("a free note on where things stand (max 200 characters)", async () => {
    const rows = await asUser(db, editor, () =>
      q("update items set goal_note = '25 לידים פוטנציאליים' where id = $1 returning goal_note", [
        itemId,
      ]),
    );
    expect(rows).toEqual([{ goal_note: "25 לידים פוטנציאליים" }]);
    await expect(
      asUser(db, editor, () =>
        q("update items set goal_note = repeat('א', 201) where id = $1", [itemId]),
      ),
    ).rejects.toThrow(/items_goal_note_length/);
  });
});
