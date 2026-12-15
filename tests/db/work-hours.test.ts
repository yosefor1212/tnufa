import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let user: string;

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_work_hours");
  user = await createUser(db, "hours@example.com");
});
afterAll(async () => db?.end());

describe("working hours (0017)", () => {
  it("defaults to 09:00–18:00", async () => {
    const { rows } = await db.query("select work_start, work_end from profiles where id = $1", [
      user,
    ]);
    expect(rows[0]).toEqual({ work_start: "09:00:00", work_end: "18:00:00" });
  });

  it("I can change mine, and the end must be after the start", async () => {
    await asUser(db, user, () =>
      db.query("update profiles set work_start = '08:00', work_end = '16:30' where id = $1", [
        user,
      ]),
    );
    const { rows } = await db.query("select work_start, work_end from profiles where id = $1", [
      user,
    ]);
    expect(rows[0]).toEqual({ work_start: "08:00:00", work_end: "16:30:00" });
    await expect(
      asUser(db, user, () =>
        db.query("update profiles set work_start = '17:00', work_end = '09:00' where id = $1", [
          user,
        ]),
      ),
    ).rejects.toThrow(/profiles_work_hours_valid/);
  });
});
