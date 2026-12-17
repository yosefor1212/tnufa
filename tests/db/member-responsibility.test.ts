import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let owner: string;
let editor: string;
let item: string;

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_member_responsibility");
  owner = await createUser(db, "mr-owner@example.com");
  editor = await createUser(db, "mr-editor@example.com");
  item = (
    await asUser(db, owner, () =>
      db.query(
        "insert into items (owner_id, name, type) values ($1, 'עסק', 'business') returning id",
        [owner],
      ),
    )
  ).rows[0].id;
  await db.query("insert into item_members (item_id, user_id, role) values ($1, $2, 'editor')", [
    item,
    editor,
  ]);
});

afterAll(async () => {
  await db.end();
});

const setArea = (as: string, who: string, text: string | null) =>
  asUser(db, as, () =>
    db.query(
      "update item_members set responsibility = $3 where item_id = $1 and user_id = $2 returning user_id",
      [item, who, text],
    ),
  );

describe("area of responsibility", () => {
  it("the owner sets and clears a participant's area", async () => {
    expect((await setArea(owner, editor, "שיווק")).rowCount).toBe(1);
    const row = await db.query(
      "select responsibility from item_members where item_id = $1 and user_id = $2",
      [item, editor],
    );
    expect(row.rows[0].responsibility).toBe("שיווק");
    expect((await setArea(owner, editor, null)).rowCount).toBe(1);
  });

  it("a participant cannot set their own or someone else's area", async () => {
    expect((await setArea(editor, editor, "הכול")).rowCount).toBe(0);
    expect((await setArea(editor, owner, "הכול")).rowCount).toBe(0);
  });

  it("the owner's own row stays untouched (policy never lets the owner row change)", async () => {
    expect((await setArea(owner, owner, "הכול")).rowCount).toBe(0);
  });

  it("refuses a text over 60 characters", async () => {
    await expect(setArea(owner, editor, "א".repeat(61))).rejects.toThrow();
  });
});
