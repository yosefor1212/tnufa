import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let owner: string;
let outsider: string;

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_projects");
  owner = await createUser(db, "projects-owner@example.com");
  outsider = await createUser(db, "projects-outsider@example.com");
});
afterAll(async () => db?.end());

const newItem = async (name: string) =>
  (
    await asUser(db, owner, () =>
      db.query("insert into items (owner_id, name, type) values ($1, $2, 'idea') returning id", [
        owner,
        name,
      ]),
    )
  ).rows[0].id as string;

describe("projects and importance order (0032)", () => {
  it("gives every new item a default 'כללי' project", async () => {
    const item = await newItem("עם פרויקט");
    const rows = await asUser(db, owner, () =>
      db.query("select name, is_default from projects where item_id = $1", [item]),
    );
    expect(rows.rows).toEqual([{ name: "כללי", is_default: true }]);
  });

  it("puts a task without a project into the default project", async () => {
    const item = await newItem("משימות");
    const task = await asUser(db, owner, () =>
      db.query(
        "insert into tasks (item_id, title, created_by) values ($1, 'א', $2) returning project_id",
        [item, owner],
      ),
    );
    const def = await asUser(db, owner, () =>
      db.query("select id from projects where item_id = $1 and is_default", [item]),
    );
    expect(task.rows[0].project_id).toBe(def.rows[0].id);
  });

  it("rejects a project of another item", async () => {
    const a = await newItem("א");
    const b = await newItem("ב");
    const pa = await asUser(db, owner, () =>
      db.query("insert into projects (item_id, name) values ($1, 'שיווק') returning id", [a]),
    );
    await expect(
      asUser(db, owner, () =>
        db.query("insert into tasks (item_id, title, project_id) values ($1, 'x', $2)", [
          b,
          pa.rows[0].id,
        ]),
      ),
    ).rejects.toThrow();
  });

  it("hides projects from outsiders, and the default project cannot be deleted by hand", async () => {
    const item = await newItem("פרטי");
    const seen = await asUser(db, outsider, () =>
      db.query("select id from projects where item_id = $1", [item]),
    );
    expect(seen.rows).toHaveLength(0);
    await expect(
      asUser(db, outsider, () =>
        db.query("insert into projects (item_id, name) values ($1, 'חדש')", [item]),
      ),
    ).rejects.toThrow();
    const del = await asUser(db, owner, () =>
      db.query("delete from projects where item_id = $1 and is_default", [item]),
    );
    expect(del.rowCount).toBe(0);
  });

  it("stores the manual order, focus now and not relevant on the item", async () => {
    const item = await newItem("מסודר");
    await asUser(db, owner, () =>
      db.query(
        "update items set importance_rank = 2, focus_now = true, focus_until = '2027-01-31', not_relevant_at = now() where id = $1",
        [item],
      ),
    );
    const row = await asUser(db, owner, () =>
      db.query(
        "select importance_rank, focus_now, to_char(focus_until, 'YYYY-MM-DD') as until, not_relevant_at is not null as nr from items where id = $1",
        [item],
      ),
    );
    expect(row.rows[0]).toEqual({
      importance_rank: 2,
      focus_now: true,
      until: "2027-01-31",
      nr: true,
    });
  });
});
