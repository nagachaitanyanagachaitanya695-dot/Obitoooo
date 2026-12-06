"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { services } from "@/content/site";
import SectionTitle from "./SectionTitle";

export default function Services() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".svc-row").forEach((row) => {
        gsap.from(row.querySelectorAll(".svc-in"), {
          yPercent: 100,
          opacity: 0,
          duration: 1.1,
          ease: "expo.out",
          stagger: 0.06,
          scrollTrigger: { trigger: row, start: "top 90%" },
        });
        gsap.from(row.querySelector(".svc-line"), {
          scaleX: 0,
          duration: 1.4,
          ease: "expo.out",
          scrollTrigger: { trigger: row, start: "top 92%" },
        });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} id="services" className="relative px-5 py-28 sm:px-10">
      <SectionTitle index="02" label="Services" lines={["What I", "build"]} />

      <div className="mt-16 border-t border-bone/10">
        {services.map((s, i) => (
          <div
            key={s.title}
            className="svc-row group relative grid grid-cols-[2.5rem_1fr] items-center gap-x-4 gap-y-3 overflow-hidden px-2 py-7 sm:px-4 md:grid-cols-[4rem_1.2fr_1fr] md:py-9"
            data-cursor=""
          >
            <div className="svc-line absolute inset-x-0 bottom-0 h-px origin-left bg-bone/10" />
            <span className="svc-in font-mono text-xs text-blood">0{i + 1}</span>
            <h3 className="svc-in font-display text-[clamp(2rem,5.6vw,5.4rem)] uppercase leading-[0.95]">
              <span className="svc-title">{s.title}</span>
            </h3>
            <div className="svc-in col-start-2 md:col-start-3">
              <p className="text-sm leading-relaxed text-bone/65 md:text-base">{s.desc}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {s.tags.map((t) => (
                  <span key={t} className="rounded-full border border-current/20 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.15em] opacity-70">
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
