"use client";

import Link from "next/link";
import { buySteps, categories, offersIn, picks, type Offer } from "@/content/store";
import { pickTab, useTab, type Tab } from "@/lib/store-tab";
import Deals from "./Deals";
import OfferCard from "./OfferCard";

const TABS: { id: Tab; label: string; colour: string }[] = [{ id: "all", label: "All", colour: "#f6f1ec" }, ...categories];

/** The store, right after the first screen. No sideways rows on phones: they catch the thumb that wants to scroll the page. */
export default function Shelf() {
  const tab = useTab();
  const shown: Offer[] = tab === "all" ? picks.slice(0, 4) : offersIn(tab);

  return (
    <section id="store" className="relative scroll-mt-28 pb-16 pt-14 sm:pb-24 sm:pt-20" aria-labelledby="store-title">
      <h2 id="store-title" className="readable px-5 leading-[0.9] sm:px-10">
        <span className="block font-display text-[clamp(3rem,6vw,5.6rem)] uppercase sm:inline">Buy anything, </span>
        <span className="font-serif text-[clamp(3rem,6vw,5.6rem)] italic text-gradient pr-[0.08em]">one cart.</span>
      </h2>

      <Deals className="mt-6" />

      <div role="tablist" aria-label="Store" className="mt-6 flex justify-between gap-1 px-5 sm:justify-start sm:gap-2 sm:px-10">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls="shelf"
            onClick={() => pickTab(t.id)}
            className="min-h-11 rounded-full border px-[clamp(0.45rem,2.4vw,0.7rem)] font-mono text-[clamp(9.5px,2.75vw,11px)] font-medium uppercase tracking-[0.01em] transition-colors sm:px-4 sm:text-[11px] sm:tracking-[0.12em]"
            style={tab === t.id ? { background: t.colour, borderColor: t.colour, color: "#000" } : { borderColor: `color-mix(in srgb, ${t.colour} 60%, transparent)`, color: t.colour, background: "rgb(8 3 14 / 0.75)" }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div
        id="shelf"
        role="tabpanel"
        aria-labelledby={`tab-${tab}`}
        className="mt-5 grid grid-cols-2 gap-3 px-5 pb-4 sm:gap-4 sm:px-10 md:grid-cols-3 xl:grid-cols-4"
      >
        {shown.map((o, i) => (
          <OfferCard key={o.id} o={o} eager={i < 2} small />
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-5 px-5 sm:px-10 lg:flex-row lg:items-center lg:justify-between">
        <ol className="glass hidden sm:grid gap-x-8 gap-y-3 rounded-3xl p-5 text-sm sm:grid-cols-3 lg:max-w-4xl">
          {buySteps.map((s, i) => (
            <li key={s.title} className="flex gap-3">
              <span className="w-3.5 shrink-0 font-display text-2xl leading-none text-ember">{i + 1}</span>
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
