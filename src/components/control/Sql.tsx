"use client";

import { useState } from "react";
import { button, input, type Api } from "./ui";
import VirtualList from "./VirtualList";

type Result = { columns: string[]; rows: unknown[][]; cut: boolean; ms: number };

const EXAMPLES: [string, string][] = [
  ["Latest", "SELECT id, name, service, budget, status, created_at FROM inquiries ORDER BY id DESC LIMIT 50"],
  ["Per day", "SELECT created_at::date AS day, count(*) FROM inquiries GROUP BY 1 ORDER BY 1 DESC"],
  ["By service", "SELECT service, status, count(*) FROM inquiries GROUP BY 1, 2 ORDER BY 3 DESC"],
  ["Sign-ins", "SELECT at, ok FROM admin.login_attempts ORDER BY id DESC LIMIT 50"],
  ["All tables", "SELECT table_schema, table_name FROM information_schema.tables WHERE table_schema IN ('public', 'admin') ORDER BY 1, 2"],
];
const show = (v: unknown) => (v === null ? "NULL" : typeof v === "object" ? JSON.stringify(v) : String(v));

export default function Sql({ api }: { api: Api }) {
  const [sql, setSql] = useState(EXAMPLES[0][1]);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    setError("");
    try {
      setResult(await api<Result>("sql", "POST", { sql }));
    } catch (e) {
      setResult(null);
      setError((e as Error).message);
    }
    setBusy(false);
  };

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {EXAMPLES.map(([name, text]) => (
          <button key={name} onClick={() => setSql(text)} className={button}>
            {name}
          </button>
        ))}
      </div>
      <textarea
        value={sql}
        onChange={(e) => setSql(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) run();
        }}
        rows={5}
        spellCheck={false}
        aria-label="SQL"
        className={`${input} shrink-0 font-mono text-sm`}
      />
      <div className="flex flex-wrap items-center gap-4">
        <button onClick={run} disabled={busy} className={`${button} border-bone bg-bone text-ink`}>
          {busy ? "Running…" : "Run"}
        </button>
        <span className="text-sm text-bone/80">
          {result ? `${result.rows.length} rows${result.cut ? " (cut off here)" : ""} in ${result.ms} ms` : "Read only: nothing you type here can change or delete data."}
        </span>
      </div>
      {error && (
        <p role="alert" className="whitespace-pre-wrap font-mono text-sm text-blood">
          {error}
        </p>
      )}
      {result && (
        <div className="min-h-0 flex-1 overflow-x-auto rounded-2xl border border-bone/20">
          <div className="flex h-full flex-col font-mono text-sm" style={{ minWidth: result.columns.length * 170 }}>
            <div className="flex border-b border-bone/30 font-semibold">
              {result.columns.map((c, i) => (
                <div key={i} className="flex-1 truncate px-4 py-3">
                  {c}
                </div>
              ))}
            </div>
            <VirtualList
              items={result.rows}
              rowHeight={40}
              className="min-h-0 flex-1"
              render={(row) => (
                <div className="flex h-full items-center border-b border-bone/10">
                  {row.map((v, i) => (
                    <div key={i} className={`flex-1 truncate px-4 ${v === null ? "text-bone/60" : ""}`} title={show(v)}>
                      {show(v)}
                    </div>
                  ))}
                </div>
              )}
            />
          </div>
        </div>
      )}
    </div>
  );
}
