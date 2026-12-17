import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let owner: string;
let viewer: string;
let outsider: string;
let item: string;

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_documents");
  owner = await createUser(db, "doc-owner@example.com");
  viewer = await createUser(db, "doc-viewer@example.com");
  outsider = await createUser(db, "doc-outsider@example.com");
  item = (
    await asUser(db, owner, () =>
      db.query(
        "insert into items (owner_id, name, type) values ($1, 'מסמכים', 'business') returning id",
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

const add = (user: string, visibility: string, url = "https://example.com/a") =>
  asUser(db, user, () =>
    db.query(
      "insert into item_documents (item_id, title, url, visibility) values ($1, $2, $3, $4)",
      [item, `doc ${visibility}`, url, visibility],
    ),
  );
const titles = async (user: string) =>
  (
    await asUser(db, user, () =>
      db.query("select title from item_documents where item_id = $1 order by title", [item]),
    )
  ).rows.map((r) => r.title);

describe("item documents (0039)", () => {
  it("shows a viewer only the documents meant for everyone, the owner all of them", async () => {
    await add(owner, "all");
    await add(owner, "editors");
    expect(await titles(owner)).toEqual(["doc all", "doc editors"]);
    expect(await titles(viewer)).toEqual(["doc all"]);
    expect(await titles(outsider)).toEqual([]);
  });

  it("lets only editors add, and refuses unsafe links", async () => {
    await expect(add(viewer, "all")).rejects.toThrow();
    await expect(add(outsider, "all")).rejects.toThrow();
    await expect(add(owner, "all", "javascript:alert(1)")).rejects.toThrow();
    await expect(add(owner, "everyone")).rejects.toThrow();
  });
});
