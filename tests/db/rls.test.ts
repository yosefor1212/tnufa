import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let owner: string;
let editor: string;
let viewer: string;
let stranger: string;
let itemId: string;

const q = async <R extends Record<string, unknown>>(sql: string, params: unknown[] = []) =>
  (await db.query<R>(sql, params)).rows;

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_rls");
  owner = await createUser(db, "owner@example.com");
  editor = await createUser(db, "editor@example.com");
  viewer = await createUser(db, "viewer@example.com");
  stranger = await createUser(db, "stranger@example.com");

  const [item] = await asUser(db, owner, () =>
    q<{ id: string }>(
      "insert into items (owner_id, name, type) values ($1, 'בול בקטע', 'idea') returning id",
      [owner],
    ),
  );
  itemId = item.id;
  // memberships are normally created by accepting an invitation (later stage)
  await q(
    "insert into item_members (item_id, user_id, role) values ($1,$2,'editor'),($1,$3,'viewer')",
    [itemId, editor, viewer],
  );
});

afterAll(async () => {
  await db.end();
});

describe("profiles", () => {
  it("creates a profile with defaults on sign-up", async () => {
    const [p] = await q<{
      timezone: string;
      week_start: number;
      focus_limit: number;
      stuck_days: number;
      plan: string;
      display_name: string;
    }>("select * from profiles where id = $1", [owner]);
    expect(p).toMatchObject({
      timezone: "Asia/Jerusalem",
      week_start: 0,
      focus_limit: 3,
      stuck_days: 14,
      plan: "free",
      display_name: "owner",
    });
  });

  it("lets a user edit own preferences but not plan or other profiles", async () => {
    await asUser(db, owner, () =>
      q("update profiles set display_name = 'יוסי', stuck_days = 10 where id = $1", [owner]),
    );
    await expect(
      asUser(db, owner, () => q("update profiles set plan = 'pro' where id = $1", [owner])),
    ).rejects.toThrow(/permission denied/);
    const rows = await asUser(db, stranger, () =>
      q("update profiles set display_name = 'x' where id = $1 returning id", [owner]),
    );
    expect(rows).toHaveLength(0);
  });

  it("rejects an unknown time zone", async () => {
    await expect(
      asUser(db, owner, () =>
        q("update profiles set timezone = 'Mars/Base' where id = $1", [owner]),
      ),
    ).rejects.toThrow(/invalid timezone/);
  });

  it("shows co-members' profiles but not strangers'", async () => {
    const seen = await asUser(db, editor, () => q<{ id: string }>("select id from profiles"));
    expect(seen.map((r) => r.id).sort()).toEqual([owner, editor, viewer].sort());
    const strangerSees = await asUser(db, stranger, () => q("select id from profiles"));
    expect(strangerSees).toHaveLength(1);
  });
});

describe("items", () => {
  it("adds the creator as owner and logs a create event", async () => {
    const members = await q<{ user_id: string; role: string }>(
      "select user_id, role from item_members where item_id = $1 and role = 'owner'",
      [itemId],
    );
    expect(members).toEqual([{ user_id: owner, role: "owner" }]);
    const events = await q<{ kind: string }>("select kind from item_events where item_id = $1", [
      itemId,
    ]);
    expect(events.map((e) => e.kind)).toContain("create");
  });

  it("cannot create an item for someone else", async () => {
    await expect(
      asUser(db, stranger, () =>
        q("insert into items (owner_id, name, type) values ($1, 'x', 'idea')", [owner]),
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it("hides items from non-members (tests 8)", async () => {
    expect(await asUser(db, stranger, () => q("select id from items"))).toHaveLength(0);
    expect(await asUser(db, null, () => q("select id from items").catch(() => []))).toHaveLength(0);
  });

  it("lets an editor change stage and type, and logs both", async () => {
    await asUser(db, editor, () =>
      q("update items set stage = 'validating', type = 'business' where id = $1", [itemId]),
    );
    const events = await q<{ kind: string; from_value: string; to_value: string; user_id: string }>(
      "select kind, from_value, to_value, user_id from item_events where item_id = $1 and kind in ('stage','type') order by kind",
      [itemId],
    );
    expect(events).toEqual([
      { kind: "stage", from_value: "idea", to_value: "validating", user_id: editor },
      { kind: "type", from_value: "idea", to_value: "business", user_id: editor },
    ]);
  });

  it("keeps the stage through pause and resume", async () => {
    await asUser(db, owner, () => q("update items set is_paused = true where id = $1", [itemId]));
    await asUser(db, owner, () => q("update items set is_paused = false where id = $1", [itemId]));
    const [item] = await q<{ stage: string }>("select stage from items where id = $1", [itemId]);
    expect(item.stage).toBe("validating");
    const events = await q<{ kind: string; v: string }>(
      "select kind, coalesce(from_value, to_value) v from item_events where item_id = $1 and kind in ('pause','resume') order by created_at, kind",
      [itemId],
    );
    expect(events).toEqual([
      { kind: "pause", v: "validating" },
      { kind: "resume", v: "validating" },
    ]);
  });

  it("blocks a viewer from editing (tests 7)", async () => {
    const rows = await asUser(db, viewer, () =>
      q("update items set name = 'x' where id = $1 returning id", [itemId]),
    );
    expect(rows).toHaveLength(0);
  });

  it("allows only the owner to archive, restore and delete", async () => {
    await expect(
      asUser(db, editor, () => q("update items set archived_at = now() where id = $1", [itemId])),
    ).rejects.toThrow(/only the owner/);
    const deleted = await asUser(db, editor, () =>
      q("delete from items where id = $1 returning id", [itemId]),
    );
    expect(deleted).toHaveLength(0);
    await asUser(db, owner, () =>
      q("update items set archived_at = now() where id = $1", [itemId]),
    );
    await asUser(db, owner, () => q("update items set archived_at = null where id = $1", [itemId]));
    const kinds = await q<{ kind: string }>(
      "select kind from item_events where item_id = $1 and kind in ('archive','restore')",
      [itemId],
    );
    expect(kinds).toHaveLength(2);
  });

  it("does not let anyone change the owner", async () => {
    await expect(
      asUser(db, owner, () => q("update items set owner_id = $2 where id = $1", [itemId, editor])),
    ).rejects.toThrow(/owner cannot be changed/);
  });

  it("does not let users write history directly", async () => {
    await expect(
      asUser(db, owner, () =>
        q("insert into item_events (item_id, kind) values ($1, 'stage')", [itemId]),
      ),
    ).rejects.toThrow(/permission denied/);
  });
});

describe("tasks", () => {
  let taskId: string;

  it("editor adds a task; viewer cannot", async () => {
    const [t] = await asUser(db, editor, () =>
      q<{ id: string }>(
        "insert into tasks (item_id, title) values ($1, 'לבדוק מחירים') returning id",
        [itemId],
      ),
    );
    taskId = t.id;
    await expect(
      asUser(db, viewer, () => q("insert into tasks (item_id, title) values ($1, 'x')", [itemId])),
    ).rejects.toThrow(/row-level security/);
  });

  it("server sets completion time and who completed; undo clears them", async () => {
    await asUser(db, editor, () =>
      q("update tasks set status = 'done', completed_at = '2000-01-01' where id = $1", [taskId]),
    );
    const [done] = await q<{ completed_at: Date; completed_by: string }>(
      "select completed_at, completed_by from tasks where id = $1",
      [taskId],
    );
    expect(done.completed_by).toBe(editor);
    expect(Date.now() - done.completed_at.getTime()).toBeLessThan(60_000);
    await asUser(db, owner, () => q("update tasks set status = 'open' where id = $1", [taskId]));
    const [open] = await q<{ completed_at: Date | null }>(
      "select completed_at from tasks where id = $1",
      [taskId],
    );
    expect(open.completed_at).toBeNull();
  });

  it("viewer cannot complete, stranger cannot see", async () => {
    const rows = await asUser(db, viewer, () =>
      q("update tasks set status = 'done' where id = $1 returning id", [taskId]),
    );
    expect(rows).toHaveLength(0);
    expect(await asUser(db, stranger, () => q("select id from tasks"))).toHaveLength(0);
  });

  it("assignee must be a member", async () => {
    await expect(
      asUser(db, owner, () =>
        q("update tasks set assignee_id = $2 where id = $1", [taskId, stranger]),
      ),
    ).rejects.toThrow(/assignee must be a member/);
    await asUser(db, owner, () =>
      q("update tasks set assignee_id = $2 where id = $1", [taskId, editor]),
    );
  });

  it("next task must belong to the item", async () => {
    await asUser(db, owner, () =>
      q("update items set next_task_id = $2 where id = $1", [itemId, taskId]),
    );
    const [otherItem] = await asUser(db, stranger, () =>
      q<{ id: string }>(
        "insert into items (owner_id, name, type) values ($1,'אחר','idea') returning id",
        [stranger],
      ),
    );
    const [other] = await asUser(db, stranger, () =>
      q<{ id: string }>("insert into tasks (item_id, title) values ($1, 't') returning id", [
        otherItem.id,
      ]),
    );
    await expect(
      asUser(db, owner, () =>
        q("update items set next_task_id = $2 where id = $1", [itemId, other.id]),
      ),
    ).rejects.toThrow(/next task must belong/);
  });

  it("today list is personal and needs edit rights", async () => {
    await asUser(db, editor, () =>
      q(
        "insert into today_selections (user_id, task_id, selected_on) values ($1, $2, '2026-12-14')",
        [editor, taskId],
      ),
    );
    expect(await asUser(db, owner, () => q("select id from today_selections"))).toHaveLength(0);
    expect(await asUser(db, editor, () => q("select id from today_selections"))).toHaveLength(1);
    await expect(
      asUser(db, viewer, () =>
        q(
          "insert into today_selections (user_id, task_id, selected_on) values ($1, $2, '2026-12-14')",
          [viewer, taskId],
        ),
      ),
    ).rejects.toThrow(/row-level security/);
    await expect(
      asUser(db, editor, () =>
        q(
          "insert into today_selections (user_id, task_id, selected_on) values ($1, $2, '2026-12-14')",
          [owner, taskId],
        ),
      ),
    ).rejects.toThrow(/row-level security/);
  });
});

describe("members and invitations", () => {
  it("only the owner sees and creates invitations", async () => {
    await asUser(db, owner, () =>
      q(
        "insert into invitations (item_id, email, role, invited_by) values ($1, 'new@example.com', 'viewer', $2)",
        [itemId, owner],
      ),
    );
    expect(await asUser(db, editor, () => q("select id from invitations"))).toHaveLength(0);
    await expect(
      asUser(db, editor, () =>
        q(
          "insert into invitations (item_id, email, role, invited_by) values ($1, 'x@example.com', 'viewer', $2)",
          [itemId, editor],
        ),
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it("members cannot add themselves to items", async () => {
    await expect(
      asUser(db, stranger, () =>
        q("insert into item_members (item_id, user_id, role) values ($1, $2, 'editor')", [
          itemId,
          stranger,
        ]),
      ),
    ).rejects.toThrow(/permission denied/);
  });

  it("editor cannot promote self; owner can change roles", async () => {
    const rows = await asUser(db, editor, () =>
      q("update item_members set role = 'owner' where item_id = $1 and user_id = $2 returning 1", [
        itemId,
        editor,
      ]),
    );
    expect(rows).toHaveLength(0);
    await asUser(db, owner, () =>
      q("update item_members set role = 'editor' where item_id = $1 and user_id = $2", [
        itemId,
        viewer,
      ]),
    );
    await expect(
      asUser(db, owner, () =>
        q("update item_members set role = 'owner' where item_id = $1 and user_id = $2", [
          itemId,
          viewer,
        ]),
      ),
    ).rejects.toThrow();
  });

  it("a participant can leave; leaving clears their today picks and assignments", async () => {
    await asUser(db, editor, () =>
      q("delete from item_members where item_id = $1 and user_id = $2", [itemId, editor]),
    );
    expect(await q("select id from today_selections where user_id = $1", [editor])).toHaveLength(0);
    expect(await q("select id from tasks where assignee_id = $1", [editor])).toHaveLength(0);
    expect(
      await asUser(db, editor, () => q("select id from items where id = $1", [itemId])),
    ).toHaveLength(0);
  });

  it("the owner cannot be removed", async () => {
    const rows = await asUser(db, owner, () =>
      q("delete from item_members where item_id = $1 and user_id = $2 returning 1", [
        itemId,
        owner,
      ]),
    );
    expect(rows).toHaveLength(0);
  });
});

describe("account deletion", () => {
  it("deletes owned items and removes the user from others' items", async () => {
    const victim = await createUser(db, "victim@example.com");
    const [mine] = await asUser(db, victim, () =>
      q<{ id: string }>(
        "insert into items (owner_id, name, type) values ($1, 'שלי', 'idea') returning id",
        [victim],
      ),
    );
    await q("insert into item_members (item_id, user_id, role) values ($1, $2, 'viewer')", [
      itemId,
      victim,
    ]);
    await asUser(db, victim, () => q("select delete_my_account()"));
    expect(await q("select id from items where id = $1", [mine.id])).toHaveLength(0);
    expect(await q("select 1 from item_members where user_id = $1", [victim])).toHaveLength(0);
    expect(await q("select 1 from profiles where id = $1", [victim])).toHaveLength(0);
    expect(await q("select 1 from items where id = $1", [itemId])).toHaveLength(1);
  });

  it("anonymous cannot call it", async () => {
    await expect(asUser(db, null, () => q("select delete_my_account()"))).rejects.toThrow(
      /permission denied/,
    );
  });
});
