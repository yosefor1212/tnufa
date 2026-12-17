import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let owner: string;
let viewer: string;
let item: string;

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_document_files");
  owner = await createUser(db, "files-owner@example.com");
  viewer = await createUser(db, "files-viewer@example.com");
  item = (
    await asUser(db, owner, () =>
      db.query(
        "insert into items (owner_id, name, type) values ($1, 'קבצים', 'business') returning id",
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

const addFile = (user: string, path: string, size: number, visibility = "all") =>
  asUser(db, user, () =>
    db.query(
      `insert into item_documents (item_id, title, url, storage_path, file_name, size_bytes, visibility)
       values ($1, 'קובץ', null, $2, 'a.pdf', $3, $4)`,
      [item, path, size, visibility],
    ),
  );

describe("uploaded files in the documents folder (0043)", () => {
  it("lets an editor record a file, and a link still works", async () => {
    await addFile(owner, `${item}/a.pdf`, 1000);
    await asUser(db, owner, () =>
      db.query(
        "insert into item_documents (item_id, title, url) values ($1, 'קישור', 'https://example.com/x')",
        [item],
      ),
    );
  });

  it("is either a link or a file, never both or neither", async () => {
    await expect(
      asUser(db, owner, () =>
        db.query(
          `insert into item_documents (item_id, title, url, storage_path, file_name, size_bytes)
           values ($1, 'שניהם', 'https://example.com', 'p', 'a.pdf', 5)`,
          [item],
        ),
      ),
    ).rejects.toThrow();
    await expect(
      asUser(db, owner, () =>
        db.query("insert into item_documents (item_id, title) values ($1, 'כלום')", [item]),
      ),
    ).rejects.toThrow();
  });

  it("refuses files that are empty or over 10 MB, and non-http links", async () => {
    await expect(addFile(owner, `${item}/zero.pdf`, 0)).rejects.toThrow();
    await expect(addFile(owner, `${item}/big.pdf`, 10 * 1024 * 1024 + 1)).rejects.toThrow();
    await expect(addFile(owner, `${item}/ok.pdf`, 10 * 1024 * 1024)).resolves.toBeDefined();
    await expect(
      asUser(db, owner, () =>
        db.query(
          "insert into item_documents (item_id, title, url) values ($1, 'x', 'javascript:1')",
          [item],
        ),
      ),
    ).rejects.toThrow();
  });

  it("caps an item at 50 files", async () => {
    const other = (
      await asUser(db, owner, () =>
        db.query(
          "insert into items (owner_id, name, type) values ($1, 'הרבה', 'idea') returning id",
          [owner],
        ),
      )
    ).rows[0].id;
    for (let i = 0; i < 50; i += 1) {
      await asUser(db, owner, () =>
        db.query(
          `insert into item_documents (item_id, title, storage_path, file_name, size_bytes)
           values ($1, 'f', $2, 'a.pdf', 5)`,
          [other, `${other}/${i}.pdf`],
        ),
      );
    }
    await expect(
      asUser(db, owner, () =>
        db.query(
          `insert into item_documents (item_id, title, storage_path, file_name, size_bytes)
           values ($1, 'f', $2, 'a.pdf', 5)`,
          [other, `${other}/51.pdf`],
        ),
      ),
    ).rejects.toThrow();
  });

  it("keeps editors-only files from a viewer and lets nobody but an editor add one", async () => {
    await addFile(owner, `${item}/private.pdf`, 10, "editors");
    const seen = await asUser(db, viewer, () =>
      db.query("select storage_path from item_documents where storage_path is not null"),
    );
    expect(seen.rows.map((r) => r.storage_path)).not.toContain(`${item}/private.pdf`);
    await expect(addFile(viewer, `${item}/v.pdf`, 10)).rejects.toThrow();
  });
});
