"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { process } from "@/content/site";
import SectionTitle from "./SectionTitle";

export default function Process() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".p-fill",
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: "none",
          scrollTrigger: { trigger: ".p-steps", start: "top 65%", end: "bottom 65%", scrub: true },
        },
      );
      gsap.utils.toArray<HTMLElement>(".p-step").forEach((step) => {
        gsap.from(step.querySelectorAll(".p-in"), {
          y: 50,
          opacity: 0,
          duration: 1.1,
          ease: "expo.out",
          stagger: 0.08,
          scrollTrigger: { trigger: step, start: "top 80%" },
        });
        gsap.to(step.querySelector(".p-dot"), {
          backgroundColor: "#ff1e2d",
          boxShadow: "0 0 20px rgba(255,30,45,0.9)",
          scrollTrigger: { trigger: step, start: "top 65%", toggleActions: "play none none reverse" },
        });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} id="process" className="relative px-5 py-28 sm:px-10">
      <div className="grid gap-16 md:grid-cols-[1fr_1.2fr]">
        <div className="md:sticky md:top-28 md:self-start">
          <SectionTitle index="04" label="Process" lines={["How I", "work"]} />
          <p className="mt-8 max-w-sm text-bone/60">
            A clear, collaborative process from first call to launch day, with no black boxes. You see the
            work evolve and shape it with me at every step.
          </p>
        </div>

        <div className="p-steps relative pl-10 sm:pl-14">
          <div className="absolute bottom-0 left-[7px] top-0 w-px bg-bone/10">
            <div className="p-fill h-full w-full origin-top bg-blood" />
          </div>
          {process.map((p, i) => (
            <div key={p.title} className="p-step relative pb-20 last:pb-0">
              <span className="p-dot absolute -left-10 top-3 h-[15px] w-[15px] rounded-full border border-blood bg-ink sm:-left-14" />
              <div className="p-in font-mono text-xs text-blood">STEP 0{i + 1}</div>
              <h3 className="p-in mt-3 font-display text-[clamp(2.4rem,5vw,4.5rem)] uppercase leading-none">
                {p.title}
              </h3>
              <p className="p-in mt-4 max-w-md leading-relaxed text-bone/60">{p.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
