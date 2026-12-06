"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";

/** Big display heading whose lines slide up out of a mask when scrolled into view. */
export default function SectionTitle({
  index,
  label,
  lines,
  className = "",
}: {
  index: string;
  label: string;
  lines: string[];
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".st-line", {
        yPercent: 110,
        duration: 1.3,
        ease: "expo.out",
        stagger: 0.1,
        scrollTrigger: { trigger: root.current, start: "top 85%" },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={root} className={className}>
      <div className="mb-6 font-mono text-[11px] uppercase tracking-[0.3em] text-ash">
        <span className="text-blood">( {index} )</span> {label}
      </div>
      <h2 className="font-display text-[clamp(3.2rem,10vw,10rem)] uppercase leading-[0.88]">
        {lines.map((l, i) => (
          <span key={i} className="block overflow-hidden">
            <span className={`st-line block ${i === lines.length - 1 ? "text-outline" : ""}`}>{l}</span>
          </span>
        ))}
      </h2>
    </div>
  );
}
