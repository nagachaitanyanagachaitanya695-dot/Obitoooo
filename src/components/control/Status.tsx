"use client";

import { useEffect, useState } from "react";
import type { Api } from "./ui";

type Data = {
  db: "off" | "ok" | "down";
  ms?: number;
  email: string;
  replicas: number;
  cache: string;
  region: string;
  version: string;
  counts?: { status: string; n: number }[];
  migrations?: { name: string; applied_at: string }[];
  log?: { action: string; detail: string; at: string }[];
  pools?: { open: number; idle: number; waiting: number; max: number }[];
};
const time = (iso: string) => new Date(iso).toLocaleString("en-IN");

export default function Status({ api }: { api: Api }) {
  const [d, setD] = useState<Data | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api<Data>("status").then(setD, (e: Error) => setError(e.message));
  }, [api]);

  if (error) return <p role="alert" className="text-blood">{error}</p>;
  if (!d) return <p className="text-bone/80">Loading…</p>;

  const facts: [string, string][] = [
    ["Database", d.db === "ok" ? `Connected, answers in ${d.ms} ms` : d.db === "down" ? "Not answering" : "Not connected yet"],
    ["Read replicas", String(d.replicas)],
    ["Cache", d.cache === "redis" ? "Redis, connected" : d.cache === "vercel" ? "Vercel (no Redis connected)" : "memory"],
    ["Connections", d.pools?.map((p) => `${p.open} open of ${p.max}, ${p.waiting} waiting`).join(" · ") || "None"],
    ["Email", d.email],
    ["Inquiries", d.counts?.map((c) => `${c.n} ${c.status}`).join(", ") || "None"],
    ["Server", `${d.region}, version ${d.version}`],
  ];
  return (
    <div className="h-full space-y-8 overflow-y-auto pb-8">
      {d.db === "off" && (
        <p className="rounded-2xl border border-ember p-5">
          To start saving inquiries: Vercel → Storage → Create Database → Neon, connect it to this project, then redeploy. The tables are created by that deploy.
        </p>
      )}
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3">
        {facts.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-bone/75">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {d.migrations && (
        <section>
          <h2 className="mb-3 text-lg font-semibold">Database versions</h2>
          <ul className="space-y-1.5 font-mono text-sm">
            {d.migrations.map((m) => (
              <li key={m.name}>
                {m.name} <span className="text-bone/75">{time(m.applied_at)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {!!d.log?.length && (
        <section>
          <h2 className="mb-3 text-lg font-semibold">Recent activity</h2>
          <ul className="space-y-1.5 text-sm">
            {d.log.map((l, i) => (
              <li key={i} className="truncate">
                <span className="text-bone/75">{time(l.at)}</span> {l.action} <span className="font-mono text-bone/80">{l.detail}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
