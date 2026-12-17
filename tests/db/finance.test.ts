import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let owner: string;
let viewer: string;
let outsider: string;
let item: string;

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_finance");
  owner = await createUser(db, "fin-owner@example.com");
  viewer = await createUser(db, "fin-viewer@example.com");
  outsider = await createUser(db, "fin-outsider@example.com");
  item = (
    await asUser(db, owner, () =>
      db.query(
        "insert into items (owner_id, name, type) values ($1, 'כספים', 'business') returning id",
        [owner],
      ),
    )
  ).rows[0].id;
  await db.query("insert into item_members (item_id, user_id, role) values ($1, $2, 'viewer')", [
    item,
    viewer,
  ]);
});
afterAll(async () => db?.end());

const add = (user: string, kind = "income", amount = 12345) =>
  asUser(db, user, () =>
    db.query(
      "insert into item_finance_entries (item_id, kind, amount_agorot, occurred_on) values ($1, $2, $3, '2026-12-01')",
      [item, kind, amount],
    ),
  );

describe("item finance entries (0038)", () => {
  it("lets the owner add and read entries", async () => {
    await add(owner);
    await add(owner, "expense", 500);
    const rows = await asUser(db, owner, () =>
      db.query("select * from item_finance_entries where item_id = $1", [item]),
    );
    expect(rows.rows).toHaveLength(2);
  });

  it("hides the money from a viewer and an outsider, and refuses their writes", async () => {
    for (const user of [viewer, outsider]) {
      const rows = await asUser(db, user, () =>
        db.query("select * from item_finance_entries where item_id = $1", [item]),
      );
      expect(rows.rows).toHaveLength(0);
      await expect(add(user)).rejects.toThrow();
    }
  });

  it("refuses a zero amount, an unknown kind and moving an entry to another item", async () => {
    await expect(add(owner, "income", 0)).rejects.toThrow();
    await expect(add(owner, "gift", 100)).rejects.toThrow();
    const other = (
      await asUser(db, owner, () =>
        db.query(
          "insert into items (owner_id, name, type) values ($1, 'אחר', 'business') returning id",
          [owner],
        ),
      )
    ).rows[0].id;
    await expect(
      asUser(db, owner, () =>
        db.query("update item_finance_entries set item_id = $1 where item_id = $2", [other, item]),
      ),
    ).rejects.toThrow();
  });
});
