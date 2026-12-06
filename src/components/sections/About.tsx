"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";

const TEXT =
  "I'm Obito, a developer who builds websites, web apps and 3D experiences that feel alive. I turn ideas into fast, immersive products that make people stop scrolling and start remembering. Code is my craft.";
const HIGHLIGHT = new Set(["alive.", "immersive", "remembering.", "craft."]);

const PILLARS = [
  { k: "Speed", v: "Sites that load in a blink and score high on every audit." },
  { k: "Craft", v: "Every pixel, every frame, every interaction is intentional." },
  { k: "Impact", v: "Built to turn visitors into clients and clients into fans." },
];

export default function About() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.to(".m-word", {
        opacity: 1,
        stagger: 0.1,
        ease: "none",
        scrollTrigger: { trigger: ".m-text", start: "top 80%", end: "bottom 45%", scrub: 0.6 },
      });
      gsap.from(".m-pillar", {
        y: 60,
        opacity: 0,
        duration: 1.1,
        ease: "expo.out",
        stagger: 0.12,
        scrollTrigger: { trigger: ".m-pillars", start: "top 85%" },
      });
      gsap.from(".m-rule", {
        scaleX: 0,
        duration: 1.4,
        ease: "expo.out",
        stagger: 0.12,
        scrollTrigger: { trigger: ".m-pillars", start: "top 85%" },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} id="about" className="relative px-5 pb-28 pt-[45vh] sm:px-10">
      <div className="grid gap-10 md:grid-cols-[minmax(0,14rem)_1fr]">
        <div className="font-mono text-[11px] uppercase tracking-[0.3em] text-ash">
          <span className="text-blood">( 01 )</span> About
        </div>
        <p className="m-text max-w-6xl text-[clamp(1.9rem,4.4vw,4.6rem)] font-medium leading-[1.08] tracking-tight">
          {TEXT.split(" ").map((w, i) => (
            <span
              key={i}
              className={`m-word mr-[0.24em] inline-block opacity-[0.12] ${HIGHLIGHT.has(w) ? "text-blood" : ""}`}
            >
              {w}
            </span>
          ))}
        </p>
      </div>

      <div className="m-pillars mt-24 grid gap-10 md:ml-[calc(14rem+2.5rem)] md:grid-cols-3">
        {PILLARS.map((p, i) => (
          <div key={p.k} className="m-pillar">
            <div className="m-rule mb-5 h-px origin-left bg-bone/20" />
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-xs text-blood">0{i + 1}</span>
              <h3 className="font-display text-3xl uppercase">{p.k}</h3>
            </div>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-bone/60">{p.v}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
