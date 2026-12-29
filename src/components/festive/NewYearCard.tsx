"use client";

import "./festive.css";
import { usePathname } from "next/navigation";
import { deals, dealText } from "@/content/deals";
import { linkHandler, useGo } from "@/lib/nav";

const { newYear, follow } = deals;
const files = (type: "avif" | "webp") => [700, 1050].map((w) => `/newyear/card-${w}.${type} ${w}w`).join(", ");

/** New Year on the first screen as one long, low strip, so the 3D stays free: the offer, and the snowman from our own 3D picture. */
export default function NewYearCard() {
  const go = useGo();
  const to = usePathname() === "/" ? "/#offers" : "/store#offers";
  return (
    <a
      href={to}
      onClick={linkHandler(() => go(to), "")}
      aria-label={`Happy New Year: ${newYear.percent}% off ${dealText.what}, until ${dealText.until}. ${follow}% more for Instagram followers. See the offers`}
      className="ny-strip relative flex h-[3.4rem] items-center gap-3 overflow-hidden rounded-2xl pl-3.5 text-white transition-transform duration-500 hover:-translate-y-0.5"
    >
      <span className="shrink-0 font-display text-[1.7rem] uppercase leading-none text-[#ffcf6b]">{newYear.percent}% off</span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate font-serif text-[1.08rem] italic">Happy New Year</span>
        <span className="block truncate text-[11px] font-medium text-[#dfe6ff]">
          <b className="font-semibold text-[#ffcf6b]">+{follow}%</b> on Instagram <span aria-hidden>→</span>
        </span>
      </span>
      <picture className="relative h-full w-[4.1rem] shrink-0 overflow-hidden">
        <source type="image/avif" srcSet={files("avif")} sizes="14rem" />
        <img src="/newyear/card-700.webp" srcSet={files("webp")} sizes="14rem" alt="" width={1400} height={660} fetchPriority="high" decoding="async" className="absolute -bottom-[24%] right-0 h-[142%] w-auto max-w-none" />
      </picture>
    </a>
  );
}
