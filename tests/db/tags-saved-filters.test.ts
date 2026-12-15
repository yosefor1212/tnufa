import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let owner: string;
let other: string;
let itemId: string;

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_tags");
  owner = await createUser(db, "tags-owner@example.com");
  other = await createUser(db, "tags-other@example.com");
  const { rows } = await asUser(db, owner, () =>
    db.query<{ id: string; tags: string[] }>(
      "insert into items (owner_id, name, type) values ($1, 'מיזם', 'idea') returning id, tags",
      [owner],
    ),
  );
  itemId = rows[0].id;
  expect(rows[0].tags).toEqual([]);
});
afterAll(async () => db?.end());

describe("item tags (0027)", () => {
  it("accepts clean tags and refuses bad ones", async () => {
    const set = (tags: string[]) =>
      asUser(db, owner, () => db.query("update items set tags = $2 where id = $1", [itemId, tags]));
    await set(["אונליין", "משפחה"]);
    await expect(set(["a,b"])).rejects.toThrow(/items_tags_valid/);
    await expect(set([" רווח"])).rejects.toThrow(/items_tags_valid/);
    await expect(set(["x".repeat(31)])).rejects.toThrow(/items_tags_valid/);
    await expect(set(Array.from({ length: 11 }, (_, i) => `t${i}`))).rejects.toThrow(
      /items_tags_valid/,
    );
  });
});

describe("saved filters (0027)", () => {
  it("are personal", async () => {
    await asUser(db, owner, () =>
      db.query("insert into saved_filters (name, query) values ('אונליין', 'tag=x')"),
    );
    const mine = await asUser(db, owner, () => db.query("select name from saved_filters"));
    expect(mine.rows).toHaveLength(1);
    const theirs = await asUser(db, other, () => db.query("select name from saved_filters"));
    expect(theirs.rows).toHaveLength(0);
    await expect(
      asUser(db, other, () =>
        db.query("insert into saved_filters (user_id, name, query) values ($1, 'x', '')", [owner]),
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it("allow at most 20 per person and one per name", async () => {
    await expect(
      asUser(db, owner, () =>
        db.query("insert into saved_filters (name, query) values ('אונליין', '')"),
      ),
    ).rejects.toThrow(/duplicate key/);
    for (let i = 0; i < 19; i++) {
      await asUser(db, owner, () =>
        db.query("insert into saved_filters (name, query) values ($1, '')", [`f${i}`]),
      );
    }
    await expect(
      asUser(db, owner, () =>
        db.query("insert into saved_filters (name, query) values ('עוד', '')"),
      ),
    ).rejects.toThrow(/too many saved filters/);
  });
});
