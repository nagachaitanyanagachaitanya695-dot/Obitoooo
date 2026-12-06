"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { stack } from "@/content/site";

function Row({ items, outline }: { items: string[]; outline?: boolean }) {
  const list = [...items, ...items];
  return (
    <div className="mq-row flex w-max items-center whitespace-nowrap will-change-transform">
      {list.map((t, i) => (
        <span key={i} className="flex items-center">
          <span
            className={`font-display text-[clamp(3rem,9vw,8.5rem)] uppercase leading-none ${
              outline ? "text-outline" : "text-bone"
            }`}
          >
            {t}
          </span>
          <span className="mx-[3vw] inline-block h-[1.6vw] min-h-3 w-[1.6vw] min-w-3 rotate-45 bg-blood" />
        </span>
      ))}
    </div>
  );
}

export default function Stack() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const rows = gsap.utils.toArray<HTMLElement>(".mq-row");
      const loops = rows.map((row, i) =>
        gsap.fromTo(
          row,
          { xPercent: i % 2 ? -50 : 0 },
          { xPercent: i % 2 ? 0 : -50, duration: 40, ease: "none", repeat: -1 },
        ),
      );
      // Scroll velocity speeds up and skews the marquee
      const skewTo = gsap.quickTo(rows, "skewX", { duration: 0.5, ease: "power3" });
      ScrollTrigger.create({
        trigger: root.current,
        start: "top bottom",
        end: "bottom top",
        onUpdate: (self) => {
          const v = self.getVelocity();
          const boost = Math.min(Math.abs(v) / 200, 8);
          loops.forEach((l) => {
            l.timeScale(1 + boost);
            gsap.to(l, { timeScale: 1, duration: 1.2, ease: "power2.out", overwrite: true });
          });
          skewTo(gsap.utils.clamp(-12, 12, v / -250));
        },
        onLeave: () => skewTo(0),
        onLeaveBack: () => skewTo(0),
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="relative overflow-hidden py-20">
      <div className="mb-10 px-5 font-mono text-[11px] uppercase tracking-[0.3em] text-ash sm:px-10">
        <span className="text-blood">( ✦ )</span> Tools of the trade
      </div>
      <div className="space-y-4">
        <Row items={stack.slice(0, 6)} />
        <Row items={stack.slice(6)} outline />
      </div>
    </section>
  );
}
