"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { processSteps } from "@/content/studio";
import Chapter from "./Chapter";

export default function Process() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".pr-line", { yPercent: 110, duration: 1.3, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: root.current, start: "top 88%" } });
      gsap.fromTo(".pr-fill", { scaleX: 0 }, { scaleX: 1, ease: "none", scrollTrigger: { trigger: ".pr-steps", start: "top 80%", end: "bottom 60%", scrub: 0.6 } });
      gsap.from(".pr-step", { y: 60, opacity: 0, duration: 1.1, ease: "expo.out", stagger: 0.1, scrollTrigger: { trigger: ".pr-steps", start: "top 85%" } });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} id="process" className="relative px-5 py-32 sm:px-10 sm:py-40" aria-labelledby="process-title">
      <Chapter n={8} name="Process" className="mb-8" />
      <h2 id="process-title" className="leading-[0.9]">
        <span className="block overflow-hidden">
          <span className="pr-line block font-display text-[clamp(3.2rem,8.5vw,8.5rem)] uppercase">Six steps.</span>
        </span>
        <span className="-ml-3 block overflow-hidden pl-3">
          <span className="pr-line block pb-[0.18em] font-serif text-[clamp(3rem,8vw,8rem)] italic">
            <span className="text-gradient -ml-[0.1em] pl-[0.1em] pr-[0.08em]">Zero surprises.</span>
          </span>
        </span>
      </h2>

      <div className="pr-steps relative mt-16">
        <div className="absolute left-0 right-0 top-[2.35rem] hidden h-px bg-bone/10 lg:block" aria-hidden>
          <div className="pr-fill h-px origin-left bg-blood shadow-[0_0_12px_rgba(255,74,90,0.8)]" />
        </div>
        <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-6">
          {processSteps.map((s, i) => (
            <li key={s.n} className="pr-step glass relative rounded-3xl p-6 lg:p-5">
              <div className="relative z-10 grid h-9 w-9 place-items-center rounded-full border border-blood bg-ink font-mono text-[11px] text-blood">{s.n}</div>
              <h3 className="mt-6 font-display text-3xl uppercase leading-none">
                {s.title}
                {i < processSteps.length - 1 && <span className="ml-2 text-blood lg:hidden">→</span>}
              </h3>
              <p className="readable mt-3 text-sm leading-relaxed text-bone/95">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
