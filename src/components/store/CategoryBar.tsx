"use client";

import "../festive/festive.css";
import { usePathname } from "next/navigation";
import type { CSSProperties } from "react";
import { categories, startsAt, type Category } from "@/content/store";
import { money } from "@/lib/cart-text";
import { linkHandler, useGo } from "@/lib/nav";
import { useNewYear } from "@/lib/season";
import { pickTab } from "@/lib/store-tab";
import { DealLink } from "./Deals";

/** What can be bought here, at the top of every page: four buttons, each in its own colour, with the price it starts at. */
export default function CategoryBar() {
  const go = useGo();
  const home = usePathname() === "/";
  const party = useNewYear();
  const open = (id: Category) => {
    pickTab(id);
    go(home ? "/#store" : `/store#${id}`);
  };
  return (
    <nav aria-label="Store" className="mt-3 grid grid-cols-4 gap-1.5 sm:flex sm:gap-2.5">
      {categories.map((c, i) => (
        <a
          key={c.id}
          href={`/store#${c.id}`}
          onClick={linkHandler(() => open(c.id), "")}
          className="tile relative flex min-h-11 flex-col items-center justify-center rounded-xl px-1 py-1.5 text-ink transition-[filter,transform] duration-300 hover:-translate-y-0.5 hover:brightness-110 sm:flex-row sm:gap-2.5 sm:rounded-full sm:px-5"
          style={{ background: `linear-gradient(160deg, color-mix(in srgb, ${c.colour} 78%, #fff), ${c.colour} 45%, color-mix(in srgb, ${c.colour} 82%, #000))` }}
        >
          {party && <span className="ny-cap" style={{ "--cap": i } as CSSProperties} aria-hidden />}
          <span className="font-mono text-[11px] font-semibold uppercase leading-none tracking-[0.02em] sm:text-xs sm:tracking-[0.1em]">{c.label}</span>
          <span className="mt-1 whitespace-nowrap text-[10px] font-medium leading-none sm:mt-0 sm:text-[11px]">from {money(startsAt(c.id, party))}</span>
        </a>
      ))}
      <DealLink className="ml-auto hidden min-h-11 lg:flex" />
    </nav>
  );
}
