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
const SIZES = "(min-width: 1024px) min(19vw, 18rem), (min-width: 640px) 17rem, 52vw";
const FIRE: [kind: number, left: string, top: string, width: string, at: number][] = [
  [0, "43%", "-24%", "24%", 0],
  [1, "70%", "-30%", "28%", -2.1],
  [2, "-4%", "-26%", "22%", -3.9],
];

/** New Year on the first screen, small enough to leave the 3D alone (its words grow with it): the offer in gold, a snowman who waves with his sparkler, fireworks. Our own 3D pictures. */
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
      <span className="ny-card @container relative block aspect-[1400/660]">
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
        <span className="left-[4%] top-[9%] whitespace-nowrap font-serif text-[8cqw] italic leading-none">Happy New Year</span>
        <span className="left-[4.4%] top-[27%] whitespace-nowrap text-[max(9.5px,4cqw)] font-medium leading-tight text-[#dfe6ff]">websites, ads &amp; combos</span>
        <span className="inset-x-0 bottom-0 h-[34%] bg-linear-to-t from-[#050822]/95 via-[#050822]/60 to-transparent" />
        <span className="bottom-[5.5%] left-[4.4%] whitespace-nowrap text-[max(10.5px,4.3cqw)] font-medium leading-none">
          <b className="font-semibold text-[#ffd06b]">+{follow}%</b> on Instagram <span aria-hidden>→</span>
        </span>
      </span>
    </a>
  );
}
