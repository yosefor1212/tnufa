import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let a: string;
let b: string;

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_calendar_sync");
  a = await createUser(db, "sync-a@example.com");
  b = await createUser(db, "sync-b@example.com");
  await db.query(
    "insert into calendar_connections (user_id, provider, refresh_token_enc) values ($1, 'google', 'secret')",
    [a],
  );
});
afterAll(async () => db?.end());

describe("calendar sync infrastructure (0025)", () => {
  it("tokens are for the server only; users see just their status", async () => {
    await expect(
      asUser(db, a, () => db.query("select refresh_token_enc from calendar_connections")),
    ).rejects.toThrow(/permission denied/);
    const mine = await asUser(db, a, () =>
      db.query("select * from public.my_calendar_connection()"),
    );
    expect(mine.rows).toHaveLength(1);
    expect(Object.keys(mine.rows[0])).not.toContain("refresh_token_enc");
    const theirs = await asUser(db, b, () =>
      db.query("select * from public.my_calendar_connection()"),
    );
    expect(theirs.rows).toHaveLength(0);
    await expect(
      asUser(db, b, () => db.query("select * from task_calendar_links")),
    ).rejects.toThrow(/permission denied/);
  });
});
