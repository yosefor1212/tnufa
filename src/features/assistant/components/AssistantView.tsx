"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { Button, Card, FormMessage, PageHeader } from "@/components/ui";
import type { Proposal } from "@/lib/ai/proposals";
import { approveProposals, askAssistant } from "../actions";
import type { AssistantData } from "../queries";

const t = he.stage3.assistant;
const GENERAL = "";

type Row = { proposal: Proposal; on: boolean; itemId: string };

/** The AI assistant (stage 3): free text in, proposals out, and nothing is created before approval. */
export function AssistantView({ data }: { data: AssistantData }) {
  const [text, setText] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [remaining, setRemaining] = useState(data.remaining);
  const [message, setMessage] = useState<string>();
  const [done, setDone] = useState<string>();
  const [pending, startTransition] = useTransition();

  const byName = (name: string | null) =>
    data.items.find((i) => i.name.trim().toLowerCase() === name?.trim().toLowerCase())?.id ??
    GENERAL;
  const chosen = rows?.filter((r) => r.on) ?? [];

  const ask = () =>
    startTransition(async () => {
      setDone(undefined);
      setMessage(undefined);
      const r = await askAssistant(text);
      if ("error" in r) {
        setRows(null);
        return setMessage(r.error);
      }
      setRemaining(r.remaining);
      setRows(
        r.proposals.map((proposal) => ({
          proposal,
          on: true,
          itemId: proposal.kind === "task" ? byName(proposal.item) : GENERAL,
        })),
      );
    });

  const approve = () =>
    startTransition(async () => {
      const r = await approveProposals(
        chosen.map((c) => ({ proposal: c.proposal, itemId: c.itemId || null })),
      );
      if ("error" in r) return setMessage(r.error);
      setMessage(undefined);
      setDone(t.done(r.created, r.failed));
      setRows(null);
      setText("");
    });

  const update = (i: number, patch: Partial<Row>) =>
    setRows((cur) => cur?.map((row, j) => (j === i ? { ...row, ...patch } : row)) ?? cur);

  return (
    <>
      <PageHeader title={t.title} subtitle={t.subtitle} />
      <div className="space-y-5">
        {!data.configured ? (
          <p role="status" className="bg-wash rounded-2xl p-4">
            {t.notConfigured}
          </p>
        ) : null}
        <div className="space-y-2" data-tour="assistant-text">
          <label htmlFor="assistant-text" className="block text-sm font-medium">
            {t.textLabel}
          </label>
          <textarea
            id="assistant-text"
            rows={6}
            dir="auto"
            value={text}
            maxLength={4000}
            disabled={!data.configured || pending}
            placeholder={t.placeholder}
            onChange={(e) => setText(e.currentTarget.value)}
            className="border-line block w-full rounded-xl border bg-white p-3 text-base"
          />
          <p className="text-muted text-sm" role="status">
            {t.quota(remaining, data.limit)}
          </p>
          <Button disabled={!data.configured || pending || !text.trim()} onClick={ask}>
            {pending && !rows ? t.asking : t.ask}
          </Button>
        </div>
        <FormMessage message={message} />
        {done ? (
          <div role="status" className="bg-wash space-y-2 rounded-2xl p-4">
            <p className="font-semibold">{done}</p>
            <Link href="/items" className="text-ink inline-flex min-h-11 items-center underline">
              {t.openItems}
            </Link>
          </div>
        ) : null}
        <Card>
          <div data-tour="assistant-proposals" className="space-y-3">
            <h2 className="text-lg font-semibold">{t.proposalsTitle}</h2>
            {rows ? (
              <>
                <p className="text-muted text-sm">{t.proposalsHint}</p>
                <ul aria-label={t.proposalsTitle} className="divide-line divide-y">
                  {rows.map((row, i) => {
                    const label =
                      row.proposal.kind === "idea" ? row.proposal.name : row.proposal.title;
                    return (
                      <li key={i} className="space-y-2 py-3">
                        <label className="flex min-h-11 items-start gap-3">
                          <input
                            type="checkbox"
                            checked={row.on}
                            aria-label={t.include(label)}
                            onChange={(e) => update(i, { on: e.currentTarget.checked })}
                            className="accent-brand-700 mt-1 size-5"
                          />
                          <span className="min-w-0 break-words">
                            <span className="text-muted block text-xs">
                              {row.proposal.kind === "idea" ? t.idea : t.task}
                            </span>
                            {label}
                          </span>
                        </label>
                        {row.proposal.kind === "task" ? (
                          <select
                            aria-label={t.itemLabel(label)}
                            value={row.itemId}
                            onChange={(e) => update(i, { itemId: e.currentTarget.value })}
                            className="border-line block min-h-11 w-full rounded-xl border bg-white px-3 text-base"
                          >
                            <option value={GENERAL}>{t.general}</option>
                            {data.items.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.name}
                              </option>
                            ))}
                          </select>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
                <Button disabled={pending || !chosen.length} onClick={approve}>
                  {pending
                    ? t.working
                    : chosen.length
                      ? t.approve(chosen.length)
                      : t.nothingSelected}
                </Button>
              </>
            ) : (
              <p className="text-muted text-sm">{t.proposalsEmpty}</p>
            )}
          </div>
        </Card>
      </div>
    </>
  );
}
