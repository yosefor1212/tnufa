import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let owner: string;
let viewer: string;
let taskId: string;

const q = async <R extends Record<string, unknown>>(sql: string, params: unknown[] = []) =>
  (await db.query<R>(sql, params)).rows;

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_task_planning");
  owner = await createUser(db, "owner@example.com");
  viewer = await createUser(db, "viewer@example.com");
  const [item] = await asUser(db, owner, () =>
    q<{ id: string }>(
      "insert into items (owner_id, name, type) values ($1, 'מיזם', 'idea') returning id",
      [owner],
    ),
  );
  await q("insert into item_members (item_id, user_id, role) values ($1, $2, 'viewer')", [
    item.id,
    viewer,
  ]);
  const [task] = await asUser(db, owner, () =>
    q<{ id: string }>(
      "insert into tasks (item_id, title, urgency, scheduled_on, scheduled_at, duration_min) values ($1, 'שיחה', 'urgent', '2026-12-16', '09:30', 30) returning id",
      [item.id],
    ),
  );
  taskId = task.id;
});

afterAll(async () => {
  await db.end();
});

describe("task planning fields (stage 9a)", () => {
  it("stores urgency, day, hour and duration", async () => {
    const [row] = await q(
      "select urgency, scheduled_on::text, scheduled_at::text, duration_min from tasks where id = $1",
      [taskId],
    );
    expect(row).toEqual({
      urgency: "urgent",
      scheduled_on: "2026-12-16",
      scheduled_at: "09:30:00",
      duration_min: 30,
    });
  });

  it("rejects an unknown urgency, a silly duration and an hour without a day", async () => {
    const bad = [
      "update tasks set urgency = 'later' where id = $1",
      "update tasks set duration_min = 1000 where id = $1",
      "update tasks set scheduled_on = null where id = $1",
    ];
    for (const sql of bad) {
      await expect(asUser(db, owner, () => q(sql, [taskId]))).rejects.toThrow(
        /tasks_planning_valid/,
      );
    }
  });

  it("a viewer cannot change the plan", async () => {
    const rows = await asUser(db, viewer, () =>
      q("update tasks set urgency = 'general' where id = $1 returning id", [taskId]),
    );
    expect(rows).toHaveLength(0);
  });

  it("the migration can run again", async () => {
    const { readFileSync } = await import("node:fs");
    const sql = readFileSync(
      new URL("../../supabase/migrations/20261216000013_task_planning.sql", import.meta.url),
      "utf8",
    );
    await expect(db.query(sql)).resolves.toBeDefined();
  });
});
