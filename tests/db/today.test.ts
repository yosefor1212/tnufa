import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let user: string;
let taskId: string;

const q = async <R extends Record<string, unknown>>(sql: string, params: unknown[] = []) =>
  (await db.query<R>(sql, params)).rows;

const select = (day: string) =>
  asUser(db, user, () =>
    q("insert into today_selections (task_id, selected_on) values ($1, $2)", [taskId, day]),
  );

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_today");
  user = await createUser(db, "me@example.com");
  const [item] = await asUser(db, user, () =>
    q<{ id: string }>(
      "insert into items (owner_id, name, type) values ($1, 'בול בקטע', 'idea') returning id",
      [user],
    ),
  );
  const [task] = await asUser(db, user, () =>
    q<{ id: string }>(
      "insert into tasks (item_id, title) values ($1, 'לבדוק מחירים') returning id",
      [item.id],
    ),
  );
  taskId = task.id;
});

afterAll(async () => {
  await db.end();
});

describe("today list", () => {
  it("defaults the owner to the current user and keeps the original pick date", async () => {
    await select("2026-12-13");
    const rows = await asUser(db, user, () =>
      q<{ user_id: string; selected_on: string }>(
        "select user_id, selected_on::text from today_selections where removed_at is null",
      ),
    );
    expect(rows).toEqual([{ user_id: user, selected_on: "2026-12-13" }]);
  });

  it("does not allow the same task twice in the active list", async () => {
    await expect(select("2026-12-14")).rejects.toMatchObject({ code: "23505" });
  });

  it("removal only sets removed_at; the task can be picked again later", async () => {
    await asUser(db, user, () =>
      q(
        "update today_selections set removed_at = now() where task_id = $1 and removed_at is null",
        [taskId],
      ),
    );
    const [task] = await q<{ id: string }>("select id from tasks where id = $1", [taskId]);
    expect(task).toBeDefined(); // the task itself stays
    await select("2026-12-14");
    const active = await q<{ selected_on: string }>(
      "select selected_on::text from today_selections where removed_at is null",
    );
    expect(active).toEqual([{ selected_on: "2026-12-14" }]);
  });

  it("cannot rewrite the pick date or move a pick to another task", async () => {
    await expect(
      asUser(db, user, () => q("update today_selections set selected_on = '2026-01-01'")),
    ).rejects.toThrow(/permission denied/);
  });
});
