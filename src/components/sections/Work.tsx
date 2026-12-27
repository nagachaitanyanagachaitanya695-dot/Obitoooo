"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { projects } from "@/content/site";
import Chapter from "./Chapter";

/**
 * DOM layer of the Work flythrough. The screens themselves are WebGL
 * (three/WorkGallery.tsx); this sticky overlay names whichever one is in focus.
 */
export default function Work() {
  const root = useRef<HTMLElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const n = projects.length;

  useEffect(() => {
    const el = root.current!;
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        setActive(Math.round(self.progress * (n - 1)));
        if (bar.current) bar.current.style.transform = `scaleX(${self.progress})`;
      },
    });
    const ctx = gsap.context(() => {
      gsap.from(".w-intro", {
        yPercent: 110,
        duration: 1.3,
        ease: "expo.out",
        stagger: 0.08,
        scrollTrigger: { trigger: el, start: "top 70%" },
      });
    }, el);
    return () => {
      st.kill();
      ctx.revert();
    };
  }, [n]);

  // Swap the focused project's text with a masked slide
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(".w-swap", { yPercent: 110 }, { yPercent: 0, duration: 0.9, ease: "expo.out", stagger: 0.05 });
    }, root);
    return () => ctx.revert();
  }, [active]);

  const p = projects[active];
  const right = active % 2 === 0; // screen on the right → text on the left, and vice versa

  return (
    <section ref={root} id="work" className="relative h-[calc(var(--n)*62svh+100svh)] md:h-[calc(var(--n)*100svh+100svh)]" style={{ "--n": n } as CSSProperties}>
      <div className="sticky top-0 flex h-[100svh] flex-col justify-between overflow-hidden px-5 pb-8 pt-28 sm:px-10">
        <div className="flex items-start justify-between gap-6">
          <Chapter n={2} name="Concepts" />
          <h2 className="overflow-hidden text-right font-display text-[clamp(1.6rem,3vw,2.6rem)] uppercase leading-none">
            <span className="w-intro block">
              Things I&apos;d build <span className="text-outline-blood">for you</span>
            </span>
          </h2>
        </div>

        <div
          className={`pointer-events-none flex w-full flex-col gap-5 md:w-[38%] ${
            right ? "self-start" : "md:items-end md:self-end md:text-right"
          } mt-auto mb-10 md:my-auto`}
        >
          <div className="overflow-hidden font-mono text-xs uppercase tracking-[0.25em] text-blood">
            <span className="w-swap block">
              {String(active + 1).padStart(2, "0")} — {p.category}
            </span>
          </div>
          <h3 className="font-display text-[clamp(3.4rem,8vw,8rem)] uppercase leading-[0.88] [text-shadow:0_0_30px_rgba(2,1,3,0.9)]">
            {p.title.split(" ").map((w, i) => (
              <span key={`${active}-${i}`} className="block overflow-hidden">
                <span className="w-swap block">{w}</span>
              </span>
            ))}
          </h3>
          <div className="overflow-hidden">
            <p className="w-swap max-w-sm text-bone/90 [text-shadow:0_0_20px_rgba(2,1,3,1)]">{p.desc}</p>
          </div>
          <div className="overflow-hidden">
            <span className="w-swap inline-block rounded-full border border-bone/35 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.2em] text-bone/85">
              Concept · {p.year}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4 font-mono text-[11px] uppercase tracking-[0.25em] text-ash">
          <span>
            <span className="text-bone">{String(active + 1).padStart(2, "0")}</span> / {String(n).padStart(2, "0")}
          </span>
          <div className="h-px flex-1 bg-bone/10">
            <div ref={bar} className="h-px origin-left scale-x-0 bg-blood" />
          </div>
          <span className="hidden sm:inline">Your project could be next</span>
        </div>
      </div>
    </section>
  );
}
