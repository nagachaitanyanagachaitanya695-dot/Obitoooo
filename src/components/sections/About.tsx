"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { about } from "@/content/studio";
import { site } from "@/content/site";
import Chapter from "./Chapter";
import EyeMark from "../EyeMark";

export default function About() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".ab-line", { yPercent: 110, duration: 1.3, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: root.current, start: "top 88%" } });
      gsap.from(".ab-fade", { y: 40, opacity: 0, duration: 1.1, ease: "power3.out", stagger: 0.08, scrollTrigger: { trigger: ".ab-body", start: "top 85%" } });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} id="about" className="relative px-5 py-32 sm:px-10 sm:py-40" aria-labelledby="about-title">
      <Chapter n={7} name="About KNC" className="mb-8" />
      <div className="grid gap-14 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <h2 id="about-title" className="leading-[0.92]">
            <span className="block overflow-hidden">
              <span className="ab-line block font-display text-[clamp(2.8rem,6.5vw,6.5rem)] uppercase">A one-person studio</span>
            </span>
            <span className="-ml-3 block overflow-hidden pl-3">
              <span className="ab-line block pb-[0.18em] font-serif text-[clamp(2.6rem,6vw,6rem)] italic">
                <span className="text-gradient -ml-[0.1em] pl-[0.1em] pr-[0.08em]">that builds like a team.</span>
              </span>
            </span>
          </h2>
          <div className="ab-body readable mt-10 max-w-xl space-y-5 text-lg leading-relaxed text-bone/95">
            {about.body.map((p) => (
              <p key={p} className="ab-fade">
                {p}
              </p>
            ))}
          </div>
          <dl className="ab-fade glass mt-10 grid max-w-xl grid-cols-[auto_1fr] gap-x-6 gap-y-3 rounded-3xl p-6 sm:p-7">
            {about.facts.map((f) => (
              <div key={f.k} className="col-span-2 grid grid-cols-subgrid items-baseline">
                <dt className="font-mono text-[11px] uppercase tracking-[0.2em] text-blood">{f.k}</dt>
                <dd className="text-bone/95">{f.v}</dd>
              </div>
            ))}
          </dl>
          <div className="ab-fade mt-10 flex items-center gap-4">
            <EyeMark className="h-14 w-14" />
            <div>
              <div className="font-display text-2xl uppercase leading-none">{site.name}</div>
              <div className="mt-1 font-mono text-[11px] uppercase tracking-[0.2em] text-ash">Creative developer · @{site.handle}</div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {about.principles.map((pr, i) => (
            <div key={pr.k} className="ab-fade glass rounded-3xl p-7">
              <div className="flex items-baseline gap-4">
                <span className="font-mono text-xs text-blood">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="font-display text-3xl uppercase leading-none">{pr.k}</h3>
              </div>
              <p className="mt-3 text-bone/90">{pr.v}</p>
            </div>
          ))}

          {/* Honest testimonials slot: nothing invented */}
          <div className="ab-fade rounded-3xl border border-dashed border-bone/35 p-7">
            <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.25em]">
              <span className="text-ash">Client reviews</span>
              <span className="rounded-full bg-bone/10 px-3 py-1 text-bone/90">Placeholder</span>
            </div>
            <p className="mt-4 text-bone/90">
              No client reviews are published yet, and none will be made up. Reviews from real clients, with their permission, will appear here as projects are delivered.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
