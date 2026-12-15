import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let owner: string;
let other: string;
const PAYLOAD = JSON.stringify({ tasks: [{ title: "x" }] });

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_templates");
  owner = await createUser(db, "tpl-owner@example.com");
  other = await createUser(db, "tpl-other@example.com");
});
afterAll(async () => db?.end());

const add = (user: string, name: string, payload = PAYLOAD) =>
  asUser(db, user, () =>
    db.query("insert into item_templates (name, payload) values ($1, $2)", [name, payload]),
  );

describe("item templates (0028)", () => {
  it("are personal", async () => {
    await add(owner, "השקה");
    const mine = await asUser(db, owner, () => db.query("select name from item_templates"));
    expect(mine.rows).toHaveLength(1);
    const theirs = await asUser(db, other, () => db.query("select name from item_templates"));
    expect(theirs.rows).toHaveLength(0);
    const del = await asUser(db, other, () => db.query("delete from item_templates"));
    expect(del.rowCount).toBe(0);
  });

  it("need an object payload, a name, and at most 30 each", async () => {
    await expect(add(owner, "רשימה", "[]")).rejects.toThrow(/check constraint/);
    await expect(add(owner, "  ")).rejects.toThrow(/check constraint/);
    await expect(add(owner, "השקה")).rejects.toThrow(/duplicate key/);
    for (let i = 0; i < 29; i++) await add(owner, `t${i}`);
    await expect(add(owner, "עוד")).rejects.toThrow(/too many templates/);
  });
});
