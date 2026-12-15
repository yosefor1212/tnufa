import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDatabase } from "./db-helpers";

// The cron routes use the secret key (service_role). New Supabase projects grant it nothing,
// so every table it reads or writes needs an explicit grant (migration 0016).
let db: Client;

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_service_role");
});
afterAll(async () => db?.end());

describe("service_role grants", () => {
  it("can read and write every table in public", async () => {
    const { rows } = await db.query<{ table_name: string; ok: boolean }>(
      `select table_name,
         has_table_privilege('service_role', format('public.%I', table_name), 'select, insert, update, delete') as ok
       from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE'`,
    );
    expect(rows.length).toBeGreaterThan(5);
    expect(rows.filter((r) => !r.ok).map((r) => r.table_name)).toEqual([]);
  });
});
