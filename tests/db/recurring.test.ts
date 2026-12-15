import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let owner: string;
let itemId: string;
const RULE = JSON.stringify({
  freq: "daily",
  interval: 1,
  anchor: "2026-12-15",
  template: { title: "תרופה" },
});

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_recurring");
  owner = await createUser(db, "rec@example.com");
  const { rows } = await asUser(db, owner, () =>
    db.query<{ id: string }>(
      "insert into items (owner_id, name, type) values ($1, 'בית', 'idea') returning id",
      [owner],
    ),
  );
  itemId = rows[0].id;
});
afterAll(async () => db?.end());

describe("recurring tasks (0022)", () => {
  it("a rule needs a series and a known frequency", async () => {
    await expect(
      asUser(db, owner, () =>
        db.query("insert into tasks (item_id, title, recurrence) values ($1, 'x', $2)", [
          itemId,
          RULE,
        ]),
      ),
    ).rejects.toThrow(/tasks_recurrence_valid/);
    await expect(
      asUser(db, owner, () =>
        db.query(
          "insert into tasks (item_id, title, recurrence, series_id) values ($1, 'x', $2, gen_random_uuid())",
          [
            itemId,
            JSON.stringify({ freq: "hourly", anchor: "2026-12-15", template: { title: "x" } }),
          ],
        ),
      ),
    ).rejects.toThrow(/tasks_recurrence_valid/);
  });

  it("each occurrence has at most one next occurrence", async () => {
    const { rows } = await asUser(db, owner, () =>
      db.query<{ id: string; series_id: string }>(
        "insert into tasks (item_id, title, recurrence, series_id, scheduled_on) values ($1, 'תרופה', $2, gen_random_uuid(), '2026-12-15') returning id, series_id",
        [itemId, RULE],
      ),
    );
    const first = rows[0];
    const insertNext = () =>
      asUser(db, owner, () =>
        db.query(
          "insert into tasks (item_id, title, recurrence, series_id, prev_task_id, scheduled_on) values ($1, 'תרופה', $2, $3, $4, '2026-12-16')",
          [itemId, RULE, first.series_id, first.id],
        ),
      );
    await insertNext();
    await expect(insertNext()).rejects.toThrow(/duplicate key/);
  });
});

describe("task kind (0023)", () => {
  it("defaults to a task and accepts only known kinds", async () => {
    const { rows } = await asUser(db, owner, () =>
      db.query<{ kind: string }>(
        "insert into tasks (item_id, title) values ($1, 'x') returning kind",
        [itemId],
      ),
    );
    expect(rows[0].kind).toBe("task");
    await asUser(db, owner, () =>
      db.query("insert into tasks (item_id, title, kind) values ($1, 'פגישה', 'meeting')", [
        itemId,
      ]),
    );
    await expect(
      asUser(db, owner, () =>
        db.query("insert into tasks (item_id, title, kind) values ($1, 'x', 'party')", [itemId]),
      ),
    ).rejects.toThrow(/tasks_kind_valid/);
  });
});
