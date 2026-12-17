import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let owner: string;
let outsider: string;

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_goals_milestones");
  owner = await createUser(db, "goals-owner@example.com");
  outsider = await createUser(db, "goals-outsider@example.com");
});
afterAll(async () => db?.end());

const newItem = async (name: string) =>
  (
    await asUser(db, owner, () =>
      db.query(
        "insert into items (owner_id, name, type) values ($1, $2, 'business') returning id",
        [owner, name],
      ),
    )
  ).rows[0].id as string;

describe("item goals and milestones (0035)", () => {
  it("adds several goals and marks one reached when the target is met", async () => {
    const item = await newItem("מטרות");
    await asUser(db, owner, () =>
      db.query(
        "insert into item_goals (item_id, title, target, current, unit) values ($1, 'לקוחות', 10, 3, 'לקוחות'), ($1, 'הכנסה', 5000, 0, '₪')",
        [item],
      ),
    );
    let rows = (
      await db.query("select * from item_goals where item_id = $1 order by title", [item])
    ).rows;
    expect(rows).toHaveLength(2);
    expect(rows.every((r) => r.reached_at === null)).toBe(true);
    await asUser(db, owner, () =>
      db.query("update item_goals set current = 10 where item_id = $1 and title = 'לקוחות'", [
        item,
      ]),
    );
    rows = (
      await db.query("select * from item_goals where item_id = $1 and title = 'לקוחות'", [item])
    ).rows;
    expect(rows[0].reached_at).not.toBeNull();
    await asUser(db, owner, () =>
      db.query("update item_goals set current = 4 where item_id = $1 and title = 'לקוחות'", [item]),
    );
    rows = (
      await db.query("select * from item_goals where item_id = $1 and title = 'לקוחות'", [item])
    ).rows;
    expect(rows[0].reached_at).toBeNull();
  });

  it("rejects a project from another item and a goal that moves between items", async () => {
    const a = await newItem("א");
    const b = await newItem("ב");
    const project = (await db.query("select id from projects where item_id = $1 limit 1", [b]))
      .rows[0]?.id as string | undefined;
    if (project) {
      await expect(
        asUser(db, owner, () =>
          db.query("insert into item_goals (item_id, project_id, title) values ($1, $2, 'x')", [
            a,
            project,
          ]),
        ),
      ).rejects.toThrow();
    }
    const goal = (
      await asUser(db, owner, () =>
        db.query("insert into item_goals (item_id, title) values ($1, 'y') returning id", [a]),
      )
    ).rows[0].id as string;
    await expect(
      asUser(db, owner, () =>
        db.query("update item_goals set item_id = $1 where id = $2", [b, goal]),
      ),
    ).rejects.toThrow();
  });

  it("keeps one row per milestone and only the six known kinds", async () => {
    const item = await newItem("אבני דרך");
    await asUser(db, owner, () =>
      db.query(
        "insert into item_milestones (item_id, kind, done_on) values ($1, 'spec', current_date)",
        [item],
      ),
    );
    await expect(
      asUser(db, owner, () =>
        db.query("insert into item_milestones (item_id, kind) values ($1, 'spec')", [item]),
      ),
    ).rejects.toThrow();
    await expect(
      asUser(db, owner, () =>
        db.query("insert into item_milestones (item_id, kind) values ($1, 'party')", [item]),
      ),
    ).rejects.toThrow();
  });

  it("hides goals and milestones from outsiders and blocks their writes", async () => {
    const item = await newItem("פרטי");
    await asUser(db, owner, () =>
      db.query("insert into item_goals (item_id, title) values ($1, 'סודי')", [item]),
    );
    await asUser(db, owner, () =>
      db.query("insert into item_milestones (item_id, kind) values ($1, 'launch')", [item]),
    );
    const goals = await asUser(db, outsider, () =>
      db.query("select * from item_goals where item_id = $1", [item]),
    );
    const miles = await asUser(db, outsider, () =>
      db.query("select * from item_milestones where item_id = $1", [item]),
    );
    expect(goals.rows).toHaveLength(0);
    expect(miles.rows).toHaveLength(0);
    await expect(
      asUser(db, outsider, () =>
        db.query("insert into item_goals (item_id, title) values ($1, 'פריצה')", [item]),
      ),
    ).rejects.toThrow();
  });

  it("deletes goals and milestones with the item", async () => {
    const item = await newItem("מחיקה");
    await asUser(db, owner, () =>
      db.query("insert into item_goals (item_id, title) values ($1, 'z')", [item]),
    );
    await asUser(db, owner, () =>
      db.query("insert into item_milestones (item_id, kind) values ($1, 'setup')", [item]),
    );
    await db.query("delete from items where id = $1", [item]);
    expect(
      (await db.query("select 1 from item_goals where item_id = $1", [item])).rows,
    ).toHaveLength(0);
    expect(
      (await db.query("select 1 from item_milestones where item_id = $1", [item])).rows,
    ).toHaveLength(0);
  });
});
