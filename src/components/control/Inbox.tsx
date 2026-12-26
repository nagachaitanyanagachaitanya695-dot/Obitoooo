"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { InquiryRow } from "@/lib/server/inbox";
import { button, input, type Api } from "./ui";
import VirtualList from "./VirtualList";

const STATUSES = ["new", "replied", "won", "closed"] as const;
const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export default function Inbox({ api }: { api: Api }) {
  const [rows, setRows] = useState<InquiryRow[] | null>(null);
  const [more, setMore] = useState(false);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const loading = useRef(false);
  const run = useRef(0);

  const load = useCallback(
    async (before?: string) => {
      const my = ++run.current;
      loading.current = true;
      const q = new URLSearchParams({ ...(before && { before }), ...(status && { status }), ...(search && { q: search }) });
      try {
        const d = await api<{ rows: InquiryRow[]; more: boolean }>(`inquiries?${q}`);
        if (my !== run.current) return;
        setRows((r) => (before && r ? [...r, ...d.rows] : d.rows));
        setMore(d.more);
        setError("");
      } catch (e) {
        if (my !== run.current) return;
        setError((e as Error).message);
        setMore(false);
      } finally {
        if (my === run.current) loading.current = false;
      }
    },
    [api, status, search],
  );

  useEffect(() => {
    const t = setTimeout(() => load(), 250);
    return () => clearTimeout(t);
  }, [load]);

  const onEnd = useCallback(() => {
    if (more && !loading.current && rows?.length) load(rows[rows.length - 1].id);
  }, [more, rows, load]);

  const open = rows?.find((r) => r.id === openId);

  const change = async (row: InquiryRow, next: InquiryRow["status"]) => {
    try {
      await api("inquiries", "PATCH", { id: row.id, status: next });
      setRows((rs) => rs?.map((r) => (r.id === row.id ? { ...r, status: next } : r)) ?? null);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const remove = async (row: InquiryRow) => {
    if (!window.confirm(`Delete the inquiry from ${row.name}? This can't be undone.`)) return;
    try {
      await api("inquiries", "DELETE", { id: row.id });
      setRows((rs) => rs?.filter((r) => r.id !== row.id) ?? null);
      setOpenId(null);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex gap-2">
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email, number or text" aria-label="Search inquiries" className={input} />
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status" className={`${input} max-w-32`}>
          <option value="">All</option>
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      {error && (
        <p role="alert" className="text-sm text-blood">
          {error}
        </p>
      )}
      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className={`min-h-0 overflow-hidden rounded-2xl border border-bone/20 ${open ? "hidden lg:block" : ""}`}>
          {!rows ? (
            <p className="p-6 text-bone/80">Loading…</p>
          ) : !rows.length ? (
            <p className="p-6 text-bone/80">{search || status ? "Nothing matches." : "No inquiries yet. They appear here once a database is connected and someone uses the form."}</p>
          ) : (
            <VirtualList
              items={rows}
              rowHeight={76}
              onEnd={onEnd}
              className="h-full"
              render={(r) => (
                <button onClick={() => setOpenId(r.id)} className={`flex h-full w-full flex-col justify-center gap-1 border-b border-bone/15 px-4 text-left ${r.id === openId ? "bg-bone/15" : "hover:bg-bone/5"}`}>
                  <span className="flex items-baseline gap-3">
                    <strong className="truncate">{r.name}</strong>
                    {r.status === "new" && <span className="text-xs text-ember">new</span>}
                    <span className="ml-auto shrink-0 text-xs text-bone/75">{when(r.created_at)}</span>
                  </span>
                  <span className="truncate text-sm text-bone/80">
                    {r.service} · {r.budget}
                  </span>
                </button>
              )}
            />
          )}
        </div>
        {open && (
          <article className="min-h-0 overflow-y-auto rounded-2xl border border-bone/20 p-5 sm:p-7">
            <button onClick={() => setOpenId(null)} className={`${button} mb-4 lg:hidden`}>
              ← Back to list
            </button>
            <h2 className="text-2xl font-semibold">{open.name}</h2>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-sm">
              {(
                [
                  ["Email", <a key="e" className="underline" href={`mailto:${open.email}`}>{open.email}</a>],
                  ["WhatsApp", <a key="w" className="underline" href={`https://wa.me/${open.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">{open.whatsapp}</a>],
                  ["Service", open.service],
                  ["Package", open.package ?? "Not sure"],
                  ["Budget", open.budget],
                  ["Deadline", open.deadline],
                  ["Received", when(open.created_at)],
                  ["Emailed to you", open.emailed ? "Yes" : "No"],
                ] as [string, React.ReactNode][]
              ).map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-bone/75">{k}</dt>
                  <dd className="break-words">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 whitespace-pre-wrap break-words border-t border-bone/20 pt-5">{open.description}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {STATUSES.map((s) => (
                <button key={s} onClick={() => change(open, s)} aria-pressed={open.status === s} className={`${button} ${open.status === s ? "border-bone bg-bone text-ink" : ""}`}>
                  {s}
                </button>
              ))}
              <button onClick={() => remove(open)} className={`${button} border-blood! text-blood!`}>
                Delete
              </button>
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
