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

describe("file space by plan (0044)", () => {
  const newOwner = async (email: string, plan?: string) => {
    const u = await createUser(db, email);
    if (plan) await db.query("update profiles set plan = $2 where id = $1", [u, plan]);
    const id = (
      await asUser(db, u, () =>
        db.query(
          "insert into items (owner_id, name, type) values ($1, 'מקום', 'idea') returning id",
          [u],
        ),
      )
    ).rows[0].id as string;
    return { u, id };
  };
  const put = (u: string, id: string, n: number, bytes: number) =>
    asUser(db, u, () =>
      db.query(
        `insert into item_documents (item_id, title, storage_path, file_name, size_bytes)
         values ($1, 'f', $2, 'a.pdf', $3)`,
        [id, `${id}/${n}.pdf`, bytes],
      ),
    );
  const MB = 1024 * 1024;

  it("gives the free plan 50 MB, counted over all the owner's items", async () => {
    const { u, id } = await newOwner("space-free@example.com");
    for (let i = 0; i < 5; i += 1) await put(u, id, i, 10 * MB);
    await expect(put(u, id, 9, 1)).rejects.toThrow(/storage_quota/);
    const second = (
      await asUser(db, u, () =>
        db.query(
          "insert into items (owner_id, name, type) values ($1, 'עוד', 'idea') returning id",
          [u],
        ),
      )
    ).rows[0].id;
    await expect(put(u, second, 1, 1)).rejects.toThrow(/storage_quota/);
  });

  it("gives a paid plan 2 GB, and a participant sees the owner's space", async () => {
    const { u, id } = await newOwner("space-pro@example.com", "pro");
    for (let i = 0; i < 6; i += 1) await put(u, id, i, 10 * MB);
    const mine = await asUser(db, u, () =>
      db.query('select used, "limit" from item_storage($1)', [id]),
    );
    expect(Number(mine.rows[0].used)).toBe(60 * MB);
    expect(Number(mine.rows[0].limit)).toBe(2 * 1024 * MB);
    const stranger = await createUser(db, "space-stranger@example.com");
    const none = await asUser(db, stranger, () => db.query("select * from item_storage($1)", [id]));
    expect(none.rowCount).toBe(0);
  });

  it("frees space when a file is deleted", async () => {
    const { u, id } = await newOwner("space-free2@example.com");
    for (let i = 0; i < 5; i += 1) await put(u, id, i, 10 * MB);
    await asUser(db, u, () =>
      db.query("delete from item_documents where storage_path = $1", [`${id}/0.pdf`]),
    );
    await expect(put(u, id, 7, 10 * MB)).resolves.toBeDefined();
  });
});
