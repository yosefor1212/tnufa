import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let owner: string;
let editor: string;
let itemId: string;

const q = async <R extends Record<string, unknown>>(sql: string, params: unknown[] = []) =>
  (await db.query<R>(sql, params)).rows;

type Ev = {
  kind: string;
  from_value: string | null;
  to_value: string | null;
  user_id: string | null;
};
const lastEvent = async () =>
  (
    await q<Ev>(
      "select kind, from_value, to_value, user_id from item_events where item_id = $1 order by created_at desc, id desc limit 1",
      [itemId],
    )
  )[0];

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_activity");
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

describe("activity log: who did what", () => {
  let taskId: string;

  it("logs task creation with the creator", async () => {
    const [t] = await asUser(db, editor, () =>
      q<{ id: string }>(
        "insert into tasks (item_id, title) values ($1, 'לבנות אתר') returning id",
        [itemId],
      ),
    );
    taskId = t.id;
    expect(await lastEvent()).toEqual({
      kind: "task_create",
      from_value: null,
      to_value: "לבנות אתר",
      user_id: editor,
    });
  });

  it("logs completion and reopening by the person who did it", async () => {
    await asUser(db, editor, () => q("update tasks set status = 'done' where id = $1", [taskId]));
    expect(await lastEvent()).toMatchObject({ kind: "task_complete", user_id: editor });
    await asUser(db, owner, () => q("update tasks set status = 'open' where id = $1", [taskId]));
    expect(await lastEvent()).toMatchObject({ kind: "task_reopen", user_id: owner });
  });

  it("logs rename and assignment", async () => {
    await asUser(db, owner, () =>
      q("update tasks set title = 'לבנות דף נחיתה', assignee_id = $2 where id = $1", [
        taskId,
        editor,
      ]),
    );
    const kinds = await q<{ kind: string; to_value: string }>(
      "select kind, to_value from item_events where task_id = $1 and kind in ('task_rename','task_assign') order by kind::text",
      [taskId],
    );
    expect(kinds).toEqual([
      { kind: "task_assign", to_value: editor },
      { kind: "task_rename", to_value: "לבנות דף נחיתה" },
    ]);
  });

  it("logs choosing the next step and editing item details", async () => {
    await asUser(db, editor, () =>
      q("update items set next_task_id = $2 where id = $1", [itemId, taskId]),
    );
    expect(await lastEvent()).toMatchObject({
      kind: "next_task",
      to_value: "לבנות דף נחיתה",
      user_id: editor,
    });
    await asUser(db, editor, () =>
      q("update items set notes = 'https://example.com' where id = $1", [itemId]),
    );
    expect(await lastEvent()).toMatchObject({ kind: "details", user_id: editor });
    await asUser(db, owner, () => q("update items set name = 'מיזם חדש' where id = $1", [itemId]));
    expect(await lastEvent()).toMatchObject({
      kind: "rename",
      from_value: "מיזם",
      to_value: "מיזם חדש",
    });
  });

  it("logs task deletion, keeping the title after the task is gone", async () => {
    await asUser(db, editor, () => q("delete from tasks where id = $1", [taskId]));
    expect(await lastEvent()).toMatchObject({
      kind: "task_delete",
      to_value: "לבנות דף נחיתה",
      user_id: editor,
    });
    const [item] = await q<{ next_task_id: string | null }>(
      "select next_task_id from items where id = $1",
      [itemId],
    );
    expect(item.next_task_id).toBeNull();
  });

  it("deleting a whole item with tasks works (no orphan log rows)", async () => {
    const [other] = await asUser(db, owner, () =>
      q<{ id: string }>(
        "insert into items (owner_id, name, type) values ($1, 'למחיקה', 'idea') returning id",
        [owner],
      ),
    );
    await asUser(db, owner, () =>
      q("insert into tasks (item_id, title) values ($1, 'a'), ($1, 'b')", [other.id]),
    );
    await asUser(db, owner, () => q("delete from items where id = $1", [other.id]));
    expect(await q("select 1 from item_events where item_id = $1", [other.id])).toHaveLength(0);
  });
});
