import type { Client } from "pg";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let a: string;
let b: string;

const q = async <R extends Record<string, unknown>>(sql: string, params: unknown[] = []) =>
  (await db.query<R>(sql, params)).rows;
const seen = async (id: string) =>
  (
    await q<{ onboarded_at: Date | null }>("select onboarded_at from profiles where id = $1", [id])
  )[0].onboarded_at;

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_onboarding");
  a = await createUser(db, "a@example.com");
  b = await createUser(db, "b@example.com");
});

afterAll(async () => {
  await db.end();
});

describe("onboarding (stage 8e)", () => {
  it("a new account hasn't seen the welcome, and running the migration again doesn't change that", async () => {
    expect(await seen(a)).toBeNull();
    await q(readFileSync("supabase/migrations/20261215000011_onboarding.sql", "utf8"));
    expect(await seen(a)).toBeNull();
  });

  it("I can mark it as seen for myself only", async () => {
    await asUser(db, a, () => q("update profiles set onboarded_at = now() where id = $1", [a]));
    expect(await seen(a)).not.toBeNull();
    await asUser(db, a, () => q("update profiles set onboarded_at = now() where id = $1", [b]));
    expect(await seen(b)).toBeNull();
  });

  it("people who already used the app are marked as seen when the column is added", async () => {
    // test database only: simulate the state before this migration
    await q("alter table profiles drop column onboarded_at");
    await q(readFileSync("supabase/migrations/20261215000011_onboarding.sql", "utf8"));
    expect(await seen(a)).not.toBeNull();
    expect(await seen(b)).not.toBeNull();
  });
});
