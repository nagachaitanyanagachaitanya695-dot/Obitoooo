"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { faq } from "@/content/studio";
import Chapter from "./Chapter";

export default function Faq() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".fq-line", { yPercent: 110, duration: 1.3, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: root.current, start: "top 88%" } });
      gsap.from(".fq-item", { y: 30, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.05, scrollTrigger: { trigger: ".fq-list", start: "top 85%" } });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} id="faq" className="relative px-5 py-32 sm:px-10 sm:py-40" aria-labelledby="faq-title">
      <Chapter n={11} name="FAQ" className="mb-8" />
      <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
        <h2 id="faq-title" className="leading-[0.9]">
          <span className="block overflow-hidden">
            <span className="fq-line block font-display text-[clamp(3rem,7vw,7rem)] uppercase">Questions,</span>
          </span>
          <span className="-ml-3 block overflow-hidden pl-3">
            <span className="fq-line block pb-[0.18em] font-serif text-[clamp(2.8rem,6.5vw,6.5rem)] italic">
              <span className="text-gradient -ml-[0.1em] pl-[0.1em] pr-[0.08em]">answered.</span>
            </span>
          </span>
        </h2>
        <div className="fq-list divide-y divide-bone/10 border-y border-bone/20">
          {faq.map((f) => (
            <details key={f.q} className="fq-item group py-1">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg text-bone transition-colors hover:text-blood [&::-webkit-details-marker]:hidden">
                {f.q}
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-bone/35 font-mono text-sm text-bone/90 transition-transform duration-500 group-open:rotate-45 group-open:border-blood group-open:text-blood">
                  +
                </span>
              </summary>
              <p className="max-w-2xl pb-6 leading-relaxed text-bone/90">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
