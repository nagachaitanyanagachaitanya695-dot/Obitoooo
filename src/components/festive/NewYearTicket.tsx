"use client";

import "./festive.css";
import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { deals, dealText, newYearLeft } from "@/content/deals";
import { linkHandler, useGo } from "@/lib/nav";
import { Sleigh } from "./Santa";

const still = () => () => {};
/** Counted by the visitor's clock, so the server doesn't guess. */
const useDays = () =>
  useSyncExternalStore(
    still,
    () => Math.ceil(newYearLeft() / 86400000),
    () => 0,
  );

/** The New Year offer among the other offers. It needs nothing: the prices have it already. */
export default function NewYearTicket({ as: Title }: { as: "h2" | "h3" }) {
  const days = useDays();
  const go = useGo();
  const to = usePathname() === "/" ? "/#shelf" : "/store#websites";
  const { percent } = deals.newYear;
  return (
    <li className="ny-card relative aspect-[350/214] md:row-span-2 md:aspect-auto md:min-h-[18rem]">
      <span className="ny-stars" />
      <span className="ny-moon right-[8%] top-[7%] w-[25%] max-w-36 md:right-[19%]" aria-hidden />
      <div className="ny-hover right-[-1.5%] top-[-1%] w-[50%] max-w-[20.5rem] md:right-[11%] md:top-[1%]" aria-hidden>
        <Sleigh sizes="(min-width: 768px) 20.5rem, 46vw" />
      </div>
      <picture className="inset-0">
        <source type="image/avif" srcSet="/newyear/hills-s.avif 900w, /newyear/hills.avif 1500w" sizes="(min-width: 768px) 46rem, 120vw" />
        <img src="/newyear/hills-s.webp" srcSet="/newyear/hills-s.webp 900w, /newyear/hills.webp 1500w" sizes="(min-width: 768px) 46rem, 120vw" alt="" width={1500} height={525} loading="lazy" decoding="async" className="absolute bottom-0 right-0 h-[58%] w-auto max-w-none md:h-auto md:w-[112%]" />
      </picture>
      <span className="ny-snow" aria-hidden />
      <div className="inset-0 flex flex-col items-start p-4 sm:p-5">
        <Title className="font-serif text-[1.55rem] italic leading-none sm:text-[1.9rem]">Happy New Year</Title>
        <p className="mt-1.5 font-display uppercase leading-[0.9]">
          <span className="ny-gold block text-[clamp(2.5rem,12.4vw,3.05rem)] sm:text-[4.2rem]">{percent}% off</span>
        </p>
        <p className="mt-1.5 max-w-[11.5rem] text-[13px] font-medium leading-snug text-white sm:max-w-[15rem] sm:text-[15px]">for everybody, already taken off the prices</p>
        <div className="mt-auto flex w-full items-center justify-between gap-2">
          <a
            href={to}
            onClick={linkHandler(() => go(to), "")}
            className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full bg-[#ffcf66] px-4 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-black transition-[filter] hover:brightness-110"
          >
            Shop with {percent}% off
          </a>
          <span className="rounded-full bg-black/70 px-3 py-1.5 text-xs font-medium leading-none text-white">{days > 0 ? `${days} ${days === 1 ? "day" : "days"} left` : `Until ${dealText.until}`}</span>
        </div>
      </div>
    </li>
  );
}
