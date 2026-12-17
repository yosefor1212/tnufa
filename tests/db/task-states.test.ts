import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let owner: string;
let outsider: string;

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_task_states");
  owner = await createUser(db, "states-owner@example.com");
  outsider = await createUser(db, "states-outsider@example.com");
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

const newTask = async (item: string, title: string) =>
  (
    await asUser(db, owner, () =>
      db.query("insert into tasks (item_id, title, created_by) values ($1, $2, $3) returning id", [
        item,
        title,
        owner,
      ]),
    )
  ).rows[0].id as string;

describe("task states (0034)", () => {
  it("keeps a waiting reason and note only while the task is waiting", async () => {
    const item = await newItem("מצבים");
    const task = await newTask(item, "מחכה לתשובה");
    await asUser(db, owner, () =>
      db.query(
        "update tasks set work_state = 'waiting', waiting_reason = 'answer', waiting_note = 'מהלקוח' where id = $1",
        [task],
      ),
    );
    let row = (await db.query("select * from tasks where id = $1", [task])).rows[0];
    expect([row.work_state, row.waiting_reason, row.waiting_note]).toEqual([
      "waiting",
      "answer",
      "מהלקוח",
    ]);
    await asUser(db, owner, () =>
      db.query("update tasks set work_state = 'doing' where id = $1", [task]),
    );
    row = (await db.query("select * from tasks where id = $1", [task])).rows[0];
    expect([row.work_state, row.waiting_reason, row.waiting_note]).toEqual(["doing", null, null]);
  });

  it("clears the work state when a task is finished or cancelled, and cancelled is not done", async () => {
    const item = await newItem("סיום");
    const a = await newTask(item, "בתהליך");
    await asUser(db, owner, () =>
      db.query("update tasks set work_state = 'doing' where id = $1", [a]),
    );
    await asUser(db, owner, () => db.query("update tasks set status = 'done' where id = $1", [a]));
    let row = (await db.query("select * from tasks where id = $1", [a])).rows[0];
    expect(row.work_state).toBeNull();
    expect(row.completed_at).not.toBeNull();

    const b = await newTask(item, "לביטול");
    await asUser(db, owner, () =>
      db.query("update tasks set status = 'cancelled' where id = $1", [b]),
    );
    row = (await db.query("select * from tasks where id = $1", [b])).rows[0];
    expect(row.status).toBe("cancelled");
    expect(row.completed_at).toBeNull();
    // a cancelled task can be reopened
    await asUser(db, owner, () => db.query("update tasks set status = 'open' where id = $1", [b]));
    row = (await db.query("select * from tasks where id = $1", [b])).rows[0];
    expect(row.status).toBe("open");
  });

  it("rejects an unknown work state or reason", async () => {
    const item = await newItem("שגוי");
    const task = await newTask(item, "x");
    await expect(
      asUser(db, owner, () =>
        db.query("update tasks set work_state = 'sleeping' where id = $1", [task]),
      ),
    ).rejects.toThrow();
    await expect(
      asUser(db, owner, () =>
        db.query("update tasks set work_state = 'waiting', waiting_reason = 'mood' where id = $1", [
          task,
        ]),
      ),
    ).rejects.toThrow();
  });
});

describe("task dependencies (0034)", () => {
  it("links two tasks of one item, refuses another item, itself and cycles", async () => {
    const item = await newItem("תלויות");
    const other = await newItem("אחר");
    const a = await newTask(item, "א");
    const b = await newTask(item, "ב");
    const c = await newTask(item, "ג");
    const foreign = await newTask(other, "זר");
    const add = (t: string, d: string) =>
      asUser(db, owner, () =>
        db.query("insert into task_dependencies (task_id, depends_on_id) values ($1, $2)", [t, d]),
      );
    await add(b, a);
    await add(c, b);
    await expect(add(a, c)).rejects.toThrow(); // a -> c -> b -> a
    await expect(add(a, a)).rejects.toThrow();
    await expect(add(a, foreign)).rejects.toThrow();
  });

  it("is hidden from outsiders and cannot be written by them", async () => {
    const item = await newItem("פרטי");
    const a = await newTask(item, "א");
    const b = await newTask(item, "ב");
    await asUser(db, owner, () =>
      db.query("insert into task_dependencies (task_id, depends_on_id) values ($1, $2)", [b, a]),
    );
    const seen = await asUser(db, outsider, () =>
      db.query("select 1 from task_dependencies where task_id = $1", [b]),
    );
    expect(seen.rows).toHaveLength(0);
    await expect(
      asUser(db, outsider, () =>
        db.query("insert into task_dependencies (task_id, depends_on_id) values ($1, $2)", [a, b]),
      ),
    ).rejects.toThrow();
    const del = await asUser(db, outsider, () =>
      db.query("delete from task_dependencies where task_id = $1", [b]),
    );
    expect(del.rowCount).toBe(0);
  });

  it("goes away with its task", async () => {
    const item = await newItem("מחיקה");
    const a = await newTask(item, "א");
    const b = await newTask(item, "ב");
    await asUser(db, owner, () =>
      db.query("insert into task_dependencies (task_id, depends_on_id) values ($1, $2)", [b, a]),
    );
    await asUser(db, owner, () => db.query("delete from tasks where id = $1", [a]));
    const left = await db.query("select 1 from task_dependencies where task_id = $1", [b]);
    expect(left.rows.length).toBe(0);
  });
});
