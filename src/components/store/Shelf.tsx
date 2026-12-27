"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { buySteps, categories, offersIn, picks, type Offer } from "@/content/store";
import { pickTab, useTab, type Tab } from "@/lib/store-tab";
import OfferCard from "./OfferCard";

const TABS: { id: Tab; label: string; colour: string }[] = [{ id: "all", label: "All", colour: "#f6f1ec" }, ...categories];

/** The store, right after the first screen: swipe through it on a phone, see it all on a computer. */
export default function Shelf() {
  const tab = useTab();
  const row = useRef<HTMLDivElement>(null);
  const shown: Offer[] = tab === "all" ? picks : offersIn(tab);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else row.current?.scrollTo({ left: 0, behavior: "smooth" });
  }, [tab]);

  return (
    <section id="store" className="relative scroll-mt-28 pb-16 pt-14 sm:pb-24 sm:pt-20" aria-labelledby="store-title">
      <div className="flex flex-col gap-5 px-5 sm:px-10 lg:flex-row lg:items-end lg:justify-between">
        <h2 id="store-title" className="readable leading-[0.9]">
          <span className="block font-display text-[clamp(3rem,6vw,5.6rem)] uppercase sm:inline">Buy anything, </span>
          <span className="font-serif text-[clamp(3rem,6vw,5.6rem)] italic text-gradient pr-[0.08em]">one cart.</span>
        </h2>
        <div role="tablist" aria-label="Store" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0" data-own-drag data-lenis-prevent>
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls="shelf"
              onClick={() => pickTab(t.id)}
              className="min-h-11 shrink-0 rounded-full border px-4 font-mono text-[11px] font-medium uppercase tracking-[0.12em] transition-colors"
              style={tab === t.id ? { background: t.colour, borderColor: t.colour, color: "#000" } : { borderColor: `color-mix(in srgb, ${t.colour} 60%, transparent)`, color: t.colour, background: "rgb(8 3 14 / 0.75)" }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div
        ref={row}
        id="shelf"
        role="tabpanel"
        aria-labelledby={`tab-${tab}`}
        data-own-drag
        data-lenis-prevent-horizontal
        className="mt-7 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-4 [scrollbar-width:none] sm:scroll-px-10 sm:px-10 md:grid md:grid-cols-3 md:overflow-visible xl:grid-cols-4"
      >
        {shown.map((o, i) => (
          <div key={o.id} className="w-[74vw] max-w-[19rem] shrink-0 snap-start md:w-auto md:max-w-none">
            <OfferCard o={o} eager={i < 2} />
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-5 px-5 sm:px-10 lg:flex-row lg:items-center lg:justify-between">
        <ol className="glass grid gap-x-8 gap-y-3 rounded-3xl p-5 text-sm sm:grid-cols-3 lg:max-w-4xl">
          {buySteps.map((s, i) => (
            <li key={s.title} className="flex gap-3">
              <span className="font-display text-2xl leading-none text-ember">{i + 1}</span>
              <span className="leading-snug text-bone/95">
                <b className="font-medium text-bone">{s.title}.</b> {s.text}
              </span>
            </li>
          ))}
        </ol>
        <Link
          href="/store"
          className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-full bg-bone px-7 font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink transition-colors hover:bg-ember"
        >
          See the whole store →
        </Link>
      </div>
    </section>
  );
}
