import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "pg";
import { afterAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

/*
 * Stage 4 restore drill (docs/backup-restore.md): a full dump of a database with data is restored
 * into a new, empty database. Every public table has the same rows, and the rules (RLS) still hold
 * in the restored copy. This is the same flow as restoring a Supabase backup into a new project.
 */
const ADMIN_URL = process.env.TEST_DATABASE_URL ?? "postgres://postgres@localhost:54329/postgres";
const dir = mkdtempSync(join(tmpdir(), "tnufa-restore-"));
let restored: Client | undefined;
afterAll(async () => {
  await restored?.end();
  rmSync(dir, { recursive: true, force: true });
});

const urlFor = (name: string) => {
  const url = new URL(ADMIN_URL);
  url.pathname = `/${name}`;
  return url.toString();
};

async function counts(db: Client): Promise<Record<string, number>> {
  const tables = (
    await db.query("select tablename from pg_tables where schemaname = 'public' order by 1")
  ).rows.map((r) => r.tablename as string);
  const out: Record<string, number> = {};
  for (const t of tables)
    out[t] = Number((await db.query(`select count(*) from "${t}"`)).rows[0].count);
  return out;
}

describe("backup and restore drill", () => {
  it("restores every table and keeps the access rules", async () => {
    const source = await createTestDatabase("tnufa_test_backup_source");
    const owner = await createUser(source, "bk-owner@example.com");
    const outsider = await createUser(source, "bk-outsider@example.com");
    const item = (
      await asUser(source, owner, () =>
        source.query(
          "insert into items (owner_id, name, type) values ($1, 'לגבות', 'business') returning id",
          [owner],
        ),
      )
    ).rows[0].id;
    await asUser(source, owner, () =>
      source.query("insert into tasks (item_id, title, created_by) values ($1, 'משימה', $2)", [
        item,
        owner,
      ]),
    );
    await asUser(source, owner, () =>
      source.query(
        "insert into item_finance_entries (item_id, kind, amount_agorot, occurred_on) values ($1, 'income', 1000, '2026-12-01')",
        [item],
      ),
    );
    const before = await counts(source);
    expect(before.items).toBeGreaterThan(0);
    expect(before.tasks).toBeGreaterThan(0);
    await source.end();

    const dump = join(dir, "backup.dump");
    execFileSync("pg_dump", [
      "--format=custom",
      "--no-owner",
      "--file",
      dump,
      urlFor("tnufa_test_backup_source"),
    ]);

    const admin = new Client({ connectionString: ADMIN_URL });
    await admin.connect();
    await admin.query("drop database if exists tnufa_test_backup_restored with (force)");
    await admin.query("create database tnufa_test_backup_restored");
    await admin.end();
    // The roles already exist in the cluster (they are cluster-wide), as in a Supabase project.
    execFileSync("pg_restore", [
      "--no-owner",
      "--dbname",
      urlFor("tnufa_test_backup_restored"),
      dump,
    ]);

    restored = new Client({ connectionString: urlFor("tnufa_test_backup_restored") });
    await restored.connect();
    expect(await counts(restored)).toEqual(before);

    // the rules survived: the owner sees the money, an outsider sees nothing
    const mine = await asUser(restored, owner, () =>
      restored!.query("select id from item_finance_entries"),
    );
    expect(mine.rows).toHaveLength(1);
    const theirs = await asUser(restored, outsider, () =>
      restored!.query("select id from item_finance_entries union all select id from items"),
    );
    expect(theirs.rows).toHaveLength(0);
  });
});
