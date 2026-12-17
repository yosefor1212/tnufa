"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage, PageHeader } from "@/components/ui";
import { getTaskTitles, importTasks, type ImportResult } from "../actions";
import {
  MAX_ROWS,
  classify,
  parseCsv,
  parseJson,
  tableToDrafts,
  type Draft,
  type Table,
} from "../parse";
import { ImportRows } from "./ImportRows";
import { ImportText } from "./ImportText";
import { textToDrafts } from "../text";

const t = he.import;

/** Reads the file into a table of cells, whatever it is. Throws a message key on a bad file. */
async function readTable(file: File): Promise<Table> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".xlsx")) {
    const { readSheet } = await import("read-excel-file/browser");
    return (await readSheet(file)) as Table;
  }
  if (name.endsWith(".json")) {
    const table = parseJson(await file.text());
    if (!table) throw new Error("unreadable");
    return table;
  }
  if (/\.(csv|tsv|txt)$/.test(name)) return parseCsv(await file.text());
  throw new Error("type");
}

export function ImportView({ items }: { items: { id: string; name: string }[] }) {
  const [itemId, setItemId] = useState(items[0]?.id ?? "");
  const [drafts, setDrafts] = useState<Draft[] | null>(null);
  const [existing, setExisting] = useState<string[]>([]);
  const [skipHistory, setSkipHistory] = useState(true);
  const [excluded, setExcluded] = useState<ReadonlySet<number>>(new Set());
  const [message, setMessage] = useState<string>();
  const [result, setResult] = useState<ImportResult>();
  const [busy, startTransition] = useTransition();

  // Rows the user switched off don't reserve their title, so a later copy of it is not "a duplicate".
  const states = useMemo(
    () =>
      drafts
        ? classify(
            drafts.map((d, i) => (excluded.has(i) ? { ...d, title: "" } : d)),
            existing,
            skipHistory,
          )
        : [],
    [drafts, existing, skipHistory, excluded],
  );
  const toImport = drafts?.filter((_, i) => !excluded.has(i) && states[i] === "new") ?? [];
  const count = (s: string) => states.filter((x, i) => x === s && !excluded.has(i)).length;

  const loadTitles = (id: string) =>
    startTransition(async () => setExisting(id ? await getTaskTitles(id) : []));

  const onFile = async (file: File | undefined) => {
    setResult(undefined);
    setMessage(undefined);
    setDrafts(null);
    setExcluded(new Set());
    if (!file) return;
    setMessage(t.reading);
    try {
      const parsed = tableToDrafts(await readTable(file));
      if (!parsed.hasTitleColumn) return setMessage(t.errors.noTitle);
      if (!parsed.drafts.length) return setMessage(t.errors.empty);
      setMessage(parsed.drafts.length >= MAX_ROWS ? t.errors.tooMany(MAX_ROWS) : undefined);
      setExisting(await getTaskTitles(itemId));
      setDrafts(parsed.drafts);
    } catch (e) {
      setMessage(e instanceof Error && e.message === "type" ? t.errors.type : t.errors.unreadable);
    }
  };

  const onText = async (text: string) => {
    setResult(undefined);
    setDrafts(null);
    setExcluded(new Set());
    const found = textToDrafts(text);
    if (!found.length) return setMessage(he.import.text.empty);
    setMessage(found.length >= MAX_ROWS ? t.errors.tooMany(MAX_ROWS) : undefined);
    setExisting(await getTaskTitles(itemId));
    setDrafts(found);
  };

  const submit = () =>
    startTransition(async () => {
      const r = await importTasks(
        itemId,
        toImport.map((d) => ({ title: d.title, due: d.due, urgency: d.urgency })),
      );
      setResult(r);
      if (!("error" in r)) setDrafts(null);
    });

  const done = result && !("error" in result) ? result : null;
  return (
    <>
      <Link href="/items" className="text-ink mb-2 inline-flex min-h-11 items-center underline">
        {t.back}
      </Link>
      <PageHeader title={t.title} subtitle={t.subtitle} />
      {
        <div className="space-y-5">
          {!items.length ? <p data-tour="import-item">{t.noItems}</p> : null}
          <label className="block space-y-1" data-tour="import-item" hidden={!items.length}>
            <span className="text-sm font-medium">{t.itemLabel}</span>
            <select
              value={itemId}
              onChange={(e) => {
                setItemId(e.currentTarget.value);
                if (drafts) loadTitles(e.currentTarget.value);
              }}
              className="border-line block min-h-11 w-full rounded-xl border bg-white px-3 text-base"
            >
              {items.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name}
                </option>
              ))}
            </select>
          </label>
          <div className="space-y-1" data-tour="import-file">
            <label htmlFor="import-file" className="block text-sm font-medium">
              {t.fileLabel}
            </label>
            <input
              id="import-file"
              type="file"
              disabled={!items.length}
              accept=".xlsx,.csv,.tsv,.txt,.json"
              aria-describedby="import-file-hint"
              onChange={(e) => onFile(e.currentTarget.files?.[0])}
              className="border-line block min-h-11 w-full rounded-xl border bg-white p-2 text-base"
            />
            <p id="import-file-hint" className="text-muted text-sm">
              {t.fileHint}
            </p>
          </div>
          <ImportText disabled={!items.length} onRead={onText} />
          <div>
            <label className="flex min-h-11 items-center gap-2">
              <input
                type="checkbox"
                checked={skipHistory}
                onChange={(e) => setSkipHistory(e.currentTarget.checked)}
                aria-describedby="import-history-hint"
                className="accent-brand-700 size-5"
              />
              {t.skipHistory}
            </label>
            <p id="import-history-hint" className="text-muted text-sm">
              {t.skipHistoryHint}
            </p>
          </div>
          <FormMessage message={message} />
          <FormMessage message={result && "error" in result ? result.error : undefined} />
          {done ? (
            <div role="status" className="bg-wash space-y-2 rounded-2xl p-4">
              <p className="font-semibold">{t.done(done.created, done.skipped)}</p>
              <Link
                href={`/items/${itemId}`}
                className="text-ink inline-flex min-h-11 items-center underline"
              >
                {t.openItem}
              </Link>
            </div>
          ) : null}
          {drafts ? (
            <section className="space-y-3" aria-labelledby="import-preview-title">
              <h2 id="import-preview-title" className="text-lg font-semibold">
                {t.previewTitle}
              </h2>
              <p className="text-muted text-sm" role="status">
                {t.summary({
                  fresh: count("new"),
                  duplicate: count("duplicate"),
                  historical: count("historical"),
                  skipped: excluded.size,
                })}
              </p>
              <ImportRows
                drafts={drafts}
                states={states}
                excluded={excluded}
                onChange={(i, patch) =>
                  setDrafts((cur) => cur?.map((d, j) => (j === i ? { ...d, ...patch } : d)) ?? cur)
                }
                onToggle={(i) =>
                  setExcluded((cur) => {
                    const next = new Set(cur);
                    if (!next.delete(i)) next.add(i);
                    return next;
                  })
                }
              />
              <Button disabled={busy || !toImport.length} onClick={submit}>
                {busy ? t.working : toImport.length ? t.submit(toImport.length) : t.nothing}
              </Button>
            </section>
          ) : null}
        </div>
      }
    </>
  );
}
