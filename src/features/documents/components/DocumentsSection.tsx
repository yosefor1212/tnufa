"use client";

import { useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage, TextField } from "@/components/ui";
import type { ItemDocumentRow } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { addDocument, deleteDocument, prepareUpload, registerUpload } from "../actions";
import { ACCEPT, BUCKET, DOCUMENT_VISIBILITY, formatSize } from "../logic";

const d = he.stage3.documents;
const EMPTY = { title: "", url: "", note: "", visibility: "all" };

/** The item's documents folder (stage 3 part 4): links with a note and who may see each. */
export function DocumentsSection({
  itemId,
  documents,
  canEdit,
  storage,
}: {
  itemId: string;
  documents: ItemDocumentRow[];
  canEdit: boolean;
  storage: { used: number; limit: number } | null;
}) {
  const [adding, setAdding] = useState<"link" | "file" | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [message, setMessage] = useState<string>();
  const [pending, startTransition] = useTransition();
  const set = (k: keyof typeof EMPTY) => (e: { currentTarget: { value: string } }) => {
    const value = e.currentTarget.value;
    setForm((prev) => ({ ...prev, [k]: value }));
  };

  /** Upload in two safe steps: an address from the server, the file straight to storage, then the record. */
  const upload = async () => {
    setMessage(undefined);
    if (!file) return setMessage(d.errors.noFile);
    setUploading(true);
    try {
      const prep = await prepareUpload(itemId, { name: file.name, size: file.size });
      if ("error" in prep) return setMessage(prep.error);
      const sent = await createClient()
        .storage.from(BUCKET)
        .uploadToSignedUrl(prep.path, prep.token, file, { contentType: prep.mime });
      if (sent.error) return setMessage(d.errors.upload);
      const r = await registerUpload(itemId, {
        documentId: prep.documentId,
        path: prep.path,
        name: file.name,
        title: form.title,
        note: form.note,
        visibility: form.visibility,
      });
      setMessage(r?.error);
      if (!r?.error) {
        setForm(EMPTY);
        setFile(null);
        setAdding(null);
      }
    } catch {
      setMessage(d.errors.upload);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-3">
      <p className="text-muted text-sm">{d.hint}</p>
      {storage ? (
        <p className="text-muted text-sm" role="status">
          {d.storageLine(formatSize(storage.used), formatSize(storage.limit))}
        </p>
      ) : null}
      {documents.length ? (
        <ul aria-label={d.section}>
          {documents.map((doc) => (
            <li
              key={doc.id}
              className="border-line flex flex-wrap items-center justify-between gap-2 border-b py-2"
            >
              <span className="min-w-0 break-words">
                <span className="font-medium">{doc.title}</span>
                {doc.storage_path ? (
                  <span className="text-muted text-sm">
                    {" "}
                    · {d.fileTag(formatSize(doc.size_bytes ?? 0))}
                  </span>
                ) : null}
                {doc.visibility === "editors" ? (
                  <span className="text-muted text-sm"> · {d.editorsOnly}</span>
                ) : null}
                {doc.note ? <span className="text-muted block text-sm">{doc.note}</span> : null}
              </span>
              <span className="flex items-center gap-2">
                {doc.url ? (
                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={d.open(doc.title)}
                    className="text-ink inline-flex min-h-11 items-center underline"
                  >
                    {d.openText}
                  </a>
                ) : (
                  <a
                    href={`/export/document/${doc.id}`}
                    aria-label={d.download(doc.title)}
                    className="text-ink inline-flex min-h-11 items-center underline"
                  >
                    {d.downloadText}
                  </a>
                )}
                {canEdit ? (
                  <Button
                    variant="ghost"
                    aria-label={d.removeLabel(doc.title)}
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => setMessage((await deleteDocument(doc.id))?.error))
                    }
                  >
                    {d.remove}
                  </Button>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted">{d.empty}</p>
      )}
      {canEdit ? (
        adding ? (
          <form
            className="space-y-2"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              if (adding === "file") return void upload();
              startTransition(async () => {
                const r = await addDocument(itemId, form);
                setMessage(r?.error);
                if (!r?.error) {
                  setForm(EMPTY);
                  setAdding(null);
                }
              });
            }}
          >
            <TextField
              id="doc-title"
              label={d.titleLabel}
              maxLength={120}
              value={form.title}
              onChange={set("title")}
            />
            {adding === "file" ? (
              <label className="block space-y-1">
                <span className="text-sm font-medium">{d.fileLabel}</span>
                <input
                  id="doc-file"
                  type="file"
                  accept={ACCEPT}
                  onChange={(e) => setFile(e.currentTarget.files?.[0] ?? null)}
                  className="border-line block min-h-11 w-full rounded-xl border bg-white p-2 text-base"
                />
              </label>
            ) : (
              <TextField
                id="doc-url"
                label={d.urlLabel}
                type="url"
                dir="ltr"
                maxLength={2000}
                value={form.url}
                onChange={set("url")}
              />
            )}
            <TextField
              id="doc-note"
              label={d.noteLabel}
              maxLength={300}
              value={form.note}
              onChange={set("note")}
            />
            <label className="block space-y-1">
              <span className="text-sm font-medium">{d.visibilityLabel}</span>
              <select
                value={form.visibility}
                onChange={set("visibility")}
                className="border-line block min-h-11 w-full rounded-xl border bg-white px-3 text-base"
              >
                {DOCUMENT_VISIBILITY.map((v) => (
                  <option key={v} value={v}>
                    {d.visibility[v]}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex gap-2">
              <Button type="submit" disabled={pending || uploading}>
                {uploading ? d.uploading : d.save}
              </Button>
              <Button variant="secondary" onClick={() => setAdding(null)}>
                {he.common.cancel}
              </Button>
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setAdding("link")}>
              {d.add}
            </Button>
            <Button variant="secondary" onClick={() => setAdding("file")}>
              {d.addFile}
            </Button>
          </div>
        )
      ) : null}
      <FormMessage message={message} />
    </div>
  );
}
