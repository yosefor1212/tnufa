"use client";

import { useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage, TextField } from "@/components/ui";
import type { ItemDocumentRow } from "@/types/database";
import { addDocument, deleteDocument } from "../actions";
import { DOCUMENT_VISIBILITY } from "../logic";

const d = he.stage3.documents;
const EMPTY = { title: "", url: "", note: "", visibility: "all" };

/** The item's documents folder (stage 3 part 4): links with a note and who may see each. */
export function DocumentsSection({
  itemId,
  documents,
  canEdit,
}: {
  itemId: string;
  documents: ItemDocumentRow[];
  canEdit: boolean;
}) {
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [message, setMessage] = useState<string>();
  const [pending, startTransition] = useTransition();
  const set = (k: keyof typeof EMPTY) => (e: { currentTarget: { value: string } }) => {
    const value = e.currentTarget.value;
    setForm((prev) => ({ ...prev, [k]: value }));
  };

  return (
    <div className="space-y-3">
      <p className="text-muted text-sm">{d.hint}</p>
      {documents.length ? (
        <ul aria-label={d.section}>
          {documents.map((doc) => (
            <li
              key={doc.id}
              className="border-line flex flex-wrap items-center justify-between gap-2 border-b py-2"
            >
              <span className="min-w-0 break-words">
                <span className="font-medium">{doc.title}</span>
                {doc.visibility === "editors" ? (
                  <span className="text-muted text-sm"> · {d.editorsOnly}</span>
                ) : null}
                {doc.note ? <span className="text-muted block text-sm">{doc.note}</span> : null}
              </span>
              <span className="flex items-center gap-2">
                <a
                  href={doc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={d.open(doc.title)}
                  className="text-ink inline-flex min-h-11 items-center underline"
                >
                  {d.openText}
                </a>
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
              startTransition(async () => {
                const r = await addDocument(itemId, form);
                setMessage(r?.error);
                if (!r?.error) {
                  setForm(EMPTY);
                  setAdding(false);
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
            <TextField
              id="doc-url"
              label={d.urlLabel}
              type="url"
              dir="ltr"
              maxLength={2000}
              value={form.url}
              onChange={set("url")}
            />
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
              <Button type="submit" disabled={pending}>
                {d.save}
              </Button>
              <Button variant="secondary" onClick={() => setAdding(false)}>
                {he.common.cancel}
              </Button>
            </div>
          </form>
        ) : (
          <Button variant="secondary" onClick={() => setAdding(true)}>
            {d.add}
          </Button>
        )
      ) : null}
      <FormMessage message={message} />
    </div>
  );
}
