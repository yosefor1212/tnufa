import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let owner: string;
let other: string;
let itemId: string;
let taskId: string;

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_focus");
  owner = await createUser(db, "focus-owner@example.com");
  other = await createUser(db, "focus-other@example.com");
  itemId = (
    await asUser(db, owner, () =>
      db.query(
        "insert into items (owner_id, name, type) values ($1, 'עסק', 'business') returning id",
        [owner],
      ),
    )
  ).rows[0].id;
  taskId = (
    await asUser(db, owner, () =>
      db.query("insert into tasks (item_id, title) values ($1, 'משימה') returning id", [itemId]),
    )
  ).rows[0].id;
});
afterAll(async () => db?.end());

const add = (user: string, item: string | null, minutes = 25, task: string | null = null) =>
  asUser(db, user, () =>
    db.query(
      "insert into focus_sessions (item_id, task_id, started_at, minutes) values ($1, $2, now() - interval '30 minutes', $3)",
      [item, task, minutes],
    ),
  );

describe("focus sessions (0029)", () => {
  it("are personal, and only on items I'm a member of", async () => {
    await add(owner, itemId, 25, taskId);
    await add(owner, null, 50);
    const mine = await asUser(db, owner, () => db.query("select minutes from focus_sessions"));
    expect(mine.rows).toHaveLength(2);
    const theirs = await asUser(db, other, () => db.query("select * from focus_sessions"));
    expect(theirs.rows).toHaveLength(0);
    await expect(add(other, itemId)).rejects.toThrow(/row-level security/);
    await add(other, null, 10);
    const del = await asUser(db, other, () =>
      db.query("delete from focus_sessions where user_id = $1", [owner]),
    );
    expect(del.rowCount).toBe(0);
  });

  it("checks the minutes and the task's item", async () => {
    await expect(add(owner, itemId, 0)).rejects.toThrow(/check constraint/);
    await expect(add(owner, itemId, 181)).rejects.toThrow(/check constraint/);
    await expect(add(owner, null, 25, taskId)).rejects.toThrow(/row-level security/);
  });

  it("keeps the time when the item is deleted", async () => {
    await asUser(db, owner, () => db.query("delete from items where id = $1", [itemId]));
    const rows = await asUser(db, owner, () =>
      db.query("select item_id from focus_sessions where minutes = 25"),
    );
    expect(rows.rows[0].item_id).toBeNull();
  });
});
