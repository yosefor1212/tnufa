import type { Client } from "pg";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let a: string;
let b: string;
let mine: string;
let theirs: string;

const q = async <R extends Record<string, unknown>>(sql: string, params: unknown[] = []) =>
  (await db.query<R>(sql, params)).rows;

const newItem = async (owner: string) => {
  const [row] = await asUser(db, owner, () =>
    q<{ id: string }>(
      "insert into items (owner_id, name, type) values ($1, 'x', 'idea') returning id",
      [owner],
    ),
  );
  return row.id;
};

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_weekly_focus");
  a = await createUser(db, "a@example.com");
  b = await createUser(db, "b@example.com");
  mine = await newItem(a);
  theirs = await newItem(b);
});

afterAll(async () => {
  await db.end();
});

describe("weekly focus (stage 8d)", () => {
  it("I can save focus on my items and read only my own", async () => {
    await asUser(db, a, () =>
      q("insert into weekly_focus (week_of, item_id, position) values ('2026-12-20', $1, 1)", [
        mine,
      ]),
    );
    expect(await asUser(db, a, () => q("select item_id from weekly_focus"))).toHaveLength(1);
    expect(await asUser(db, b, () => q("select item_id from weekly_focus"))).toHaveLength(0);
  });

  it("not on items I'm not a member of, and at most 3", async () => {
    await expect(
      asUser(db, a, () =>
        q("insert into weekly_focus (week_of, item_id, position) values ('2026-12-20', $1, 2)", [
          theirs,
        ]),
      ),
    ).rejects.toThrow(/row-level security/);
    await expect(
      asUser(db, a, () =>
        q("insert into weekly_focus (week_of, item_id, position) values ('2026-12-27', $1, 4)", [
          mine,
        ]),
      ),
    ).rejects.toThrow(/check/);
  });

  it("someone else can't delete my focus; weekly_email is mine to change", async () => {
    const gone = await asUser(db, b, () => q("delete from weekly_focus returning item_id"));
    expect(gone).toHaveLength(0);
    await asUser(db, a, () => q("update profiles set weekly_email = true where id = $1", [a]));
    const [p] = await q<{ weekly_email: boolean }>(
      "select weekly_email from profiles where id = $1",
      [a],
    );
    expect(p.weekly_email).toBe(true);
  });

  it("running the migration again changes nothing", async () => {
    await q(readFileSync("supabase/migrations/20261215000010_weekly_review.sql", "utf8"));
    expect(await q("select item_id from weekly_focus")).toHaveLength(1);
  });
});
