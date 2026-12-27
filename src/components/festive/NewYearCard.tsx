"use client";

import "./festive.css";
import { usePathname } from "next/navigation";
import type { CSSProperties } from "react";
import { deals, dealText } from "@/content/deals";
import { linkHandler, useGo } from "@/lib/nav";

const { newYear, follow } = deals;
/** The golden letters are part of the picture. With another number the offer is written with real letters instead. */
const golden = newYear.percent === 10;
const files = (type: "avif" | "webp") => [700, 1050, 1400].map((w) => `/newyear/card-${w}.${type} ${w}w`).join(", ");
const SIZES = "(min-width: 1024px) min(29.5vw, 33rem), (min-width: 520px) 30rem, calc(100vw - 2.5rem)";
const FIRE: [kind: number, left: string, top: string, width: string, at: number][] = [
  [0, "43%", "-24%", "24%", 0],
  [1, "70%", "-30%", "28%", -2.1],
  [2, "-4%", "-26%", "22%", -3.9],
];

/** New Year on the first screen: the offer in gold, a snowman who waves with his sparkler, fireworks. Our own 3D pictures. */
export default function NewYearCard() {
  const go = useGo();
  const to = usePathname() === "/" ? "/#offers" : "/store#offers";
  return (
    <a
      href={to}
      onClick={linkHandler(() => go(to), "")}
      aria-label={`Happy New Year: ${newYear.percent}% off ${dealText.what}, until ${dealText.until}. ${follow}% more for Instagram followers. See the offers`}
      className="relative block transition-transform duration-500 hover:-translate-y-1"
    >
      <span className="ny-ledge" />
      <span className="ny-card relative block aspect-[1400/660]">
        <span className="ny-stars" />
        {FIRE.map(([kind, left, top, width, at]) => (
          <span key={kind} className="ny-fire" style={{ "--kind": kind, left, top, width, animationDelay: `${at}s` } as CSSProperties} />
        ))}
        {golden ? (
          <span className="ny-scene">
            <picture>
              <source type="image/avif" srcSet={files("avif")} sizes={SIZES} />
              <img src="/newyear/card-1050.webp" srcSet={files("webp")} sizes={SIZES} alt="" width={1400} height={660} fetchPriority="high" decoding="async" />
            </picture>
            <span className="ny-arm" />
            <span className="ny-spark">
              <span />
            </span>
            <span className="ny-shine">
              <span />
            </span>
          </span>
        ) : (
          <span className="left-[5%] top-[38%] font-display text-[clamp(3rem,15vw,4.6rem)] uppercase leading-none text-[#ffc861]">{newYear.percent}% off</span>
        )}
        <span className="ny-snow" />
        <span className="left-[4%] top-[9%] font-serif text-[clamp(1.5rem,7vw,2.1rem)] italic leading-none sm:text-[2.1rem] lg:text-[min(2.5vw,2.7rem)]">Happy New Year</span>
        <span className="left-[4.4%] top-[26.5%] text-[clamp(0.7rem,3.2vw,0.9rem)] font-medium leading-tight text-[#dfe6ff] lg:text-[min(1.08vw,1.15rem)]">on all websites, ads &amp; combos</span>
        <span className="bottom-[4.5%] left-[3%] rounded-full bg-black/70 px-3 py-1.5 text-[clamp(0.7rem,3.2vw,0.88rem)] font-medium leading-none lg:text-[min(1.02vw,1.1rem)]">
          <b className="font-semibold text-[#ffd06b]">+{follow}%</b> if you follow us on Instagram <span aria-hidden>→</span>
        </span>
      </span>
    </a>
  );
}
