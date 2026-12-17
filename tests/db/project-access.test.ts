import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let owner: string;
let editor: string; // chosen for the restricted project
let other: string; // editor who was not chosen
let viewer: string;
let item: string;
let secret: string; // restricted project
let secretTask: string;
let openTask: string;

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_project_access");
  owner = await createUser(db, "pa-owner@example.com");
  editor = await createUser(db, "pa-editor@example.com");
  other = await createUser(db, "pa-other@example.com");
  viewer = await createUser(db, "pa-viewer@example.com");
  item = (
    await asUser(db, owner, () =>
      db.query(
        "insert into items (owner_id, name, type) values ($1, 'עסק', 'business') returning id",
        [owner],
      ),
    )
  ).rows[0].id;
  for (const [u, role] of [
    [editor, "editor"],
    [other, "editor"],
    [viewer, "viewer"],
  ]) {
    await db.query("insert into item_members (item_id, user_id, role) values ($1, $2, $3)", [
      item,
      u,
      role,
    ]);
  }
  secret = (
    await asUser(db, owner, () =>
      db.query("insert into projects (item_id, name) values ($1, 'כספים') returning id", [item]),
    )
  ).rows[0].id;
  secretTask = (
    await asUser(db, owner, () =>
      db.query(
        "insert into tasks (item_id, title, project_id, created_by) values ($1, 'חשבונית', $2, $3) returning id",
        [item, secret, owner],
      ),
    )
  ).rows[0].id;
  openTask = (
    await asUser(db, owner, () =>
      db.query(
        "insert into tasks (item_id, title, created_by) values ($1, 'כללית', $2) returning id",
        [item, owner],
      ),
    )
  ).rows[0].id;
  await asUser(db, owner, () =>
    db.query("insert into project_members (project_id, user_id) values ($1, $2)", [secret, editor]),
  );
  await asUser(db, owner, () =>
    db.query("update projects set restricted = true where id = $1", [secret]),
  );
});
afterAll(async () => db?.end());

const taskTitles = async (user: string) =>
  (
    await asUser(db, user, () =>
      db.query("select title from tasks where item_id = $1 order by title", [item]),
    )
  ).rows.map((r) => r.title as string);

describe("permissions per project (0042)", () => {
  it("shows a restricted project's tasks only to the owner and the chosen participants", async () => {
    expect(await taskTitles(owner)).toEqual(["חשבונית", "כללית"]);
    expect(await taskTitles(editor)).toEqual(["חשבונית", "כללית"]);
    expect(await taskTitles(other)).toEqual(["כללית"]);
    expect(await taskTitles(viewer)).toEqual(["כללית"]);
  });

  it("does not let a participant who was not chosen write to the restricted project", async () => {
    await expect(
      asUser(db, other, () =>
        db.query("insert into tasks (item_id, title, project_id) values ($1, 'x', $2)", [
          item,
          secret,
        ]),
      ),
    ).rejects.toThrow();
    const upd = await asUser(db, other, () =>
      db.query("update tasks set title = 'שונה' where id = $1", [secretTask]),
    );
    expect(upd.rowCount).toBe(0);
    const del = await asUser(db, other, () =>
      db.query("delete from tasks where id = $1", [secretTask]),
    );
    expect(del.rowCount).toBe(0);
    // ...and still works on the open project
    const ok = await asUser(db, other, () =>
      db.query("update tasks set title = 'כללית' where id = $1", [openTask]),
    );
    expect(ok.rowCount).toBe(1);
  });

  it("lets a chosen editor work in the restricted project", async () => {
    const upd = await asUser(db, editor, () =>
      db.query("update tasks set title = 'חשבונית' where id = $1", [secretTask]),
    );
    expect(upd.rowCount).toBe(1);
  });

  it("keeps the restricted task out of today selections and dependencies for others", async () => {
    await asUser(db, owner, () =>
      db.query("insert into task_dependencies (task_id, depends_on_id) values ($1, $2)", [
        secretTask,
        openTask,
      ]),
    );
    const deps = (user: string) =>
      asUser(db, user, () => db.query("select task_id from task_dependencies"));
    expect((await deps(owner)).rowCount).toBe(1);
    expect((await deps(other)).rowCount).toBe(0);
  });

  it("hides task history from someone who cannot see every project", async () => {
    const kinds = async (user: string) =>
      (
        await asUser(db, user, () =>
          db.query(
            "select kind from item_events where item_id = $1 and kind::text like 'task\\_%'",
            [item],
          ),
        )
      ).rowCount;
    expect(await kinds(owner)).toBeGreaterThan(0);
    expect(await kinds(editor)).toBeGreaterThan(0);
    expect(await kinds(other)).toBe(0);
  });

  it("lets only the owner change who sees a project", async () => {
    await expect(
      asUser(db, editor, () =>
        db.query("update projects set restricted = false where id = $1", [secret]),
      ),
    ).rejects.toThrow();
    await expect(
      asUser(db, editor, () =>
        db.query("insert into project_members (project_id, user_id) values ($1, $2)", [
          secret,
          other,
        ]),
      ),
    ).rejects.toThrow();
    const del = await asUser(db, editor, () =>
      db.query("delete from project_members where project_id = $1", [secret]),
    );
    expect(del.rowCount).toBe(0);
  });

  it("accepts only participants of the item, and never the default project", async () => {
    const stranger = await createUser(db, "pa-stranger@example.com");
    await expect(
      asUser(db, owner, () =>
        db.query("insert into project_members (project_id, user_id) values ($1, $2)", [
          secret,
          stranger,
        ]),
      ),
    ).rejects.toThrow();
    await expect(
      asUser(db, owner, () =>
        db.query("update projects set restricted = true where item_id = $1 and is_default", [item]),
      ),
    ).rejects.toThrow();
  });

  it("shows project members only to the owner and to the member themselves", async () => {
    const rows = (user: string) =>
      asUser(db, user, () => db.query("select user_id from project_members"));
    expect((await rows(owner)).rowCount).toBe(1);
    expect((await rows(editor)).rowCount).toBe(1);
    expect((await rows(other)).rowCount).toBe(0);
  });

  it("opens the project to everyone again when the restriction is lifted", async () => {
    await asUser(db, owner, () =>
      db.query("update projects set restricted = false where id = $1", [secret]),
    );
    expect(await taskTitles(other)).toEqual(["חשבונית", "כללית"]);
  });
});
