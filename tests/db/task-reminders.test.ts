import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let owner: string;
let editor: string;
let itemId: string;

const q = async <R extends Record<string, unknown>>(sql: string, params: unknown[] = []) =>
  (await db.query<R>(sql, params)).rows;
type Row = { remind: string | null; remind_user_id: string | null; reminded_at: string | null };
const row = async (id: string) =>
  (await q<Row>("select remind, remind_user_id, reminded_at from tasks where id = $1", [id]))[0];

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_task_reminders");
  owner = await createUser(db, "owner@example.com");
  editor = await createUser(db, "editor@example.com");
  const [item] = await asUser(db, owner, () =>
    q<{ id: string }>(
      "insert into items (owner_id, name, type) values ($1, 'מיזם', 'idea') returning id",
      [owner],
    ),
  );
  itemId = item.id;
  await q("insert into item_members (item_id, user_id, role) values ($1, $2, 'editor')", [
    itemId,
    editor,
  ]);
});

afterAll(async () => {
  await db.end();
});

const newTask = async (user: string, cols: string, vals: string) =>
  (
    await asUser(db, user, () =>
      q<{ id: string }>(
        `insert into tasks (item_id, title, ${cols}) values ($1, 'משימה', ${vals}) returning id`,
        [itemId],
      ),
    )
  )[0].id;

describe("task reminders (stage 9b)", () => {
  it("the person who turns it on gets it, whatever the client sends", async () => {
    const id = await newTask(
      editor,
      "scheduled_on, scheduled_at, remind, remind_user_id",
      `'2026-12-16', '10:00', 'before15', '${owner}'`,
    );
    expect(await row(id)).toMatchObject({ remind: "before15", remind_user_id: editor });
  });

  it("no day, or 'at' without an hour, means no reminder", async () => {
    const a = await newTask(owner, "remind", "'morning'");
    expect((await row(a)).remind).toBeNull();
    const b = await newTask(owner, "scheduled_on, remind", "'2026-12-16', 'at'");
    expect((await row(b)).remind).toBeNull();
    const c = await newTask(owner, "scheduled_on, remind", "'2026-12-16', 'morning'");
    expect((await row(c)).remind).toBe("morning");
  });

  it("only the server marks it sent; changing the plan sends it again", async () => {
    const id = await newTask(
      owner,
      "scheduled_on, scheduled_at, remind",
      "'2026-12-16', '10:00', 'at'",
    );
    await asUser(db, owner, () => q("update tasks set reminded_at = now() where id = $1", [id]));
    expect((await row(id)).reminded_at).toBeNull();
    await q("update tasks set reminded_at = now() where id = $1", [id]); // server (no auth.uid())
    expect((await row(id)).reminded_at).not.toBeNull();
    await asUser(db, owner, () => q("update tasks set title = 'שם חדש' where id = $1", [id]));
    expect((await row(id)).reminded_at).not.toBeNull();
    await asUser(db, owner, () => q("update tasks set scheduled_at = '11:00' where id = $1", [id]));
    expect((await row(id)).reminded_at).toBeNull();
  });

  it("clearing the day drops the reminder (taking a task off 'today')", async () => {
    const id = await newTask(owner, "scheduled_on, remind", "'2026-12-16', 'morning'");
    await asUser(db, owner, () =>
      q("update tasks set scheduled_on = null, scheduled_at = null where id = $1", [id]),
    );
    expect(await row(id)).toEqual({ remind: null, remind_user_id: null, reminded_at: null });
  });

  it("rejects an unknown reminder; the migration can run again", async () => {
    await expect(
      newTask(owner, "scheduled_on, scheduled_at, remind", "'2026-12-16', '10:00', 'soon'"),
    ).rejects.toThrow(/tasks_remind_valid/);
    const { readFileSync } = await import("node:fs");
    const sql = readFileSync(
      new URL("../../supabase/migrations/20261216000014_task_reminders.sql", import.meta.url),
      "utf8",
    );
    await expect(db.query(sql)).resolves.toBeDefined();
  });
});
