"use client";

import { useState } from "react";
import Inbox from "./Inbox";
import Sql from "./Sql";
import Status from "./Status";
import { button, makeApi } from "./ui";

const TABS = ["Inquiries", "SQL", "Status"] as const;

export default function Console({ csrf }: { csrf: string }) {
  const [api] = useState(() => makeApi(csrf));
  const [tab, setTab] = useState<(typeof TABS)[number]>("Inquiries");
  const signOut = () => api("logout", "POST").finally(() => window.location.reload());

  return (
    <div className="mx-auto flex h-svh max-w-7xl flex-col px-4 pb-4 sm:px-8">
      <header className="flex flex-wrap items-center gap-2 py-4">
        <h1 className="mr-4 font-display text-2xl uppercase">Console</h1>
        <nav className="order-last flex w-full gap-2 sm:order-none sm:w-auto" aria-label="Console sections">
          {TABS.map((t) => (
            <button key={t} onClick={() => setTab(t)} aria-current={t === tab ? "page" : undefined} className={`${button} ${t === tab ? "border-bone bg-bone text-ink" : ""}`}>
              {t}
            </button>
          ))}
        </nav>
        <button onClick={signOut} className={`${button} ml-auto`}>
          Sign out
        </button>
      </header>
      <div className="min-h-0 flex-1">
        {tab === "Inquiries" && <Inbox api={api} />}
        {tab === "SQL" && <Sql api={api} />}
        {tab === "Status" && <Status api={api} />}
      </div>
    </div>
  );
}
