import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let owner: string;
let other: string;

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_today_position");
  owner = await createUser(db, "pos-owner@example.com");
  other = await createUser(db, "pos-other@example.com");
});
afterAll(async () => db?.end());

describe("today list position (0036)", () => {
  it("lets me set the position of my own selection, and nobody else's", async () => {
    const item = (
      await asUser(db, owner, () =>
        db.query(
          "insert into items (owner_id, name, type) values ($1, 'סדר', 'idea') returning id",
          [owner],
        ),
      )
    ).rows[0].id as string;
    const task = (
      await asUser(db, owner, () =>
        db.query(
          "insert into tasks (item_id, title, created_by) values ($1, 'א', $2) returning id",
          [item, owner],
        ),
      )
    ).rows[0].id as string;
    await asUser(db, owner, () =>
      db.query(
        "insert into today_selections (user_id, task_id, selected_on, position) values ($1, $2, '2026-12-24', 3)",
        [owner, task],
      ),
    );
    await asUser(db, owner, () =>
      db.query("update today_selections set position = 1 where task_id = $1", [task]),
    );
    const mine = await db.query("select position from today_selections where task_id = $1", [task]);
    expect(mine.rows[0].position).toBe(1);

    // someone else cannot move it (row-level security hides it, so nothing changes)
    await asUser(db, other, () =>
      db.query("update today_selections set position = 9 where task_id = $1", [task]),
    );
    const after = await db.query("select position from today_selections where task_id = $1", [
      task,
    ]);
    expect(after.rows[0].position).toBe(1);
  });
});
