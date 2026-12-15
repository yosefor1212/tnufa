import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let owner: string;
let editor: string;
let viewer: string;
let taskId: string;

type Entry = { id: string; title: string; done: boolean };
const edit = (user: string, op: string, id: string | null, title: string | null, done?: boolean) =>
  asUser(db, user, () =>
    db.query<{ list: Entry[] | null }>("select edit_task_checklist($1, $2, $3, $4, $5) as list", [
      taskId,
      op,
      id,
      title,
      done ?? null,
    ]),
  ).then((r) => r.rows[0].list);

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_checklist");
  owner = await createUser(db, "cl-owner@example.com");
  editor = await createUser(db, "cl-editor@example.com");
  viewer = await createUser(db, "cl-viewer@example.com");
  const { rows } = await asUser(db, owner, () =>
    db.query<{ id: string }>(
      "insert into items (owner_id, name, type) values ($1, 'מיזם', 'idea') returning id",
      [owner],
    ),
  );
  await db.query(
    "insert into item_members (item_id, user_id, role) values ($1, $2, 'editor'), ($1, $3, 'viewer')",
    [rows[0].id, editor, viewer],
  );
  const task = await asUser(db, owner, () =>
    db.query<{ id: string; checklist: Entry[] }>(
      "insert into tasks (item_id, title) values ($1, 'השקה') returning id, checklist",
      [rows[0].id],
    ),
  );
  taskId = task.rows[0].id;
  expect(task.rows[0].checklist).toEqual([]);
});
afterAll(async () => db?.end());

describe("task checklist (0026)", () => {
  it("adds, ticks, renames and removes, keeping the order", async () => {
    await edit(owner, "add", null, " לכתוב טקסט ");
    await edit(editor, "add", null, "לצלם");
    let list = (await edit(owner, "add", null, "לפרסם"))!;
    expect(list.map((e) => e.title)).toEqual(["לכתוב טקסט", "לצלם", "לפרסם"]);
    expect(list.every((e) => e.done === false && e.id.length === 12)).toBe(true);

    list = (await edit(editor, "toggle", list[1].id, null, true))!;
    expect(list.map((e) => e.done)).toEqual([false, true, false]);
    list = (await edit(owner, "rename", list[0].id, "לכתוב פוסט"))!;
    expect(list[0].title).toBe("לכתוב פוסט");
    list = (await edit(owner, "remove", list[2].id, null))!;
    expect(list.map((e) => e.title)).toEqual(["לכתוב פוסט", "לצלם"]);
  });

  it("a viewer changes nothing", async () => {
    expect(await edit(viewer, "add", null, "לא")).toBeNull();
    const { rows } = await db.query<{ n: number }>(
      "select jsonb_array_length(checklist) as n from tasks where id = $1",
      [taskId],
    );
    expect(rows[0].n).toBe(2);
  });

  it("rejects empty titles, unknown ops and more than 50 entries", async () => {
    await expect(edit(owner, "add", null, "  ")).rejects.toThrow(/checklist title/);
    await expect(edit(owner, "drop", null, null)).rejects.toThrow(/unknown checklist op/);
    await db.query(
      "update tasks set checklist = (select jsonb_agg(jsonb_build_object('id', g::text, 'title', 'x', 'done', false)) from generate_series(1, 50) g) where id = $1",
      [taskId],
    );
    await expect(edit(owner, "add", null, "עוד")).rejects.toThrow(/tasks_checklist_valid/);
  });
});
