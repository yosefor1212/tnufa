import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let a: string;
let b: string;

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_feedback");
  a = await createUser(db, "fb-a@example.com");
  b = await createUser(db, "fb-b@example.com");
});
afterAll(async () => db?.end());

const send = (user: string, as = user, kind = "bug", message = "משהו נשבר") =>
  asUser(db, user, () =>
    db.query("insert into feedback (user_id, kind, message) values ($1, $2, $3)", [
      as,
      kind,
      message,
    ]),
  );

describe("feedback (0041)", () => {
  it("lets me write one and read only mine", async () => {
    await send(a);
    await send(b, b, "idea", "רעיון");
    const mine = await asUser(db, a, () => db.query("select user_id from feedback"));
    expect(mine.rows.map((r) => r.user_id)).toEqual([a]);
  });

  it("refuses writing as someone else, an unknown kind and an empty message", async () => {
    await expect(send(a, b)).rejects.toThrow();
    await expect(send(a, a, "spam")).rejects.toThrow();
    await expect(send(a, a, "bug", "   ")).rejects.toThrow();
  });

  it("does not let me edit or delete what I sent", async () => {
    await expect(
      asUser(db, a, () => db.query("update feedback set message = 'x' where user_id = $1", [a])),
    ).rejects.toThrow();
    await expect(
      asUser(db, a, () => db.query("delete from feedback where user_id = $1", [a])),
    ).rejects.toThrow();
  });

  it("stops at 20 a day", async () => {
    const c = await createUser(db, "fb-c@example.com");
    for (let i = 0; i < 20; i++) await send(c);
    await expect(send(c)).rejects.toThrow();
  });
});
