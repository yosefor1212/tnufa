import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let owner: string;
let other: string;

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_general_item");
  owner = await createUser(db, "general-owner@example.com");
  other = await createUser(db, "general-other@example.com");
});
afterAll(async () => db?.end());

const ensure = (user: string) =>
  asUser(db, user, () => db.query("select public.ensure_general_item() as id")).then(
    (r) => r.rows[0].id as string,
  );

describe("the personal general item (0031)", () => {
  it("is created once per user, parked, and owned by me", async () => {
    const first = await ensure(owner);
    expect(first).toMatch(/^[0-9a-f-]{36}$/);
    expect(await ensure(owner)).toBe(first);
    const row = await asUser(db, owner, () =>
      db.query("select name, parked, is_general from items where id = $1", [first]),
    );
    expect(row.rows[0]).toEqual({ name: "כללי", parked: true, is_general: true });
    const role = await asUser(db, owner, () =>
      db.query("select role from item_members where item_id = $1", [first]),
    );
    expect(role.rows[0].role).toBe("owner");
  });

  it("is separate for each user and not visible to others", async () => {
    const mine = await ensure(owner);
    const theirs = await ensure(other);
    expect(theirs).not.toBe(mine);
    const seen = await asUser(db, other, () =>
      db.query("select id from items where id = $1", [mine]),
    );
    expect(seen.rows).toHaveLength(0);
  });

  it("comes back as a new one after the old one is archived", async () => {
    const old = await ensure(owner);
    await asUser(db, owner, () =>
      db.query("update items set archived_at = now() where id = $1", [old]),
    );
    const fresh = await ensure(owner);
    expect(fresh).not.toBe(old);
  });
});
