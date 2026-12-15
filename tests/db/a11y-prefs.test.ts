import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let user: string;
let other: string;

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_a11y_prefs");
  user = await createUser(db, "a11y@example.com");
  other = await createUser(db, "other@example.com");
});
afterAll(async () => db?.end());

describe("accessibility settings in the profile (0018)", () => {
  it("empty by default; I can save mine, only an object", async () => {
    const read = async () =>
      (await db.query("select a11y_prefs from profiles where id = $1", [user])).rows[0].a11y_prefs;
    expect(await read()).toEqual({});
    await asUser(db, user, () =>
      db.query(`update profiles set a11y_prefs = '{"text":2,"contrast":true}' where id = $1`, [
        user,
      ]),
    );
    expect(await read()).toEqual({ text: 2, contrast: true });
    await expect(
      asUser(db, user, () =>
        db.query(`update profiles set a11y_prefs = '[1,2]' where id = $1`, [user]),
      ),
    ).rejects.toThrow(/profiles_a11y_prefs_object/);
  });

  it("not someone else's", async () => {
    const { rowCount } = await asUser(db, user, () =>
      db.query(`update profiles set a11y_prefs = '{"links":true}' where id = $1`, [other]),
    );
    expect(rowCount).toBe(0);
  });
});
