"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { appState, READY_EVENT } from "@/lib/state";
import { site } from "@/content/site";

const WORD = "OBITO";

export default function Hero() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current!;
    const ctx = gsap.context(() => {
      gsap.set(".h-char", { yPercent: 115 });
      gsap.set(".h-fade", { opacity: 0, y: 20 });
      gsap.set(".h-type", { width: 0 });

      const play = () => {
        gsap
          .timeline({ delay: 0.35 })
          .to(".h-char", { yPercent: 0, duration: 1.4, ease: "expo.out", stagger: 0.07 })
          .to(".h-fade", { opacity: 1, y: 0, duration: 1.1, ease: "power3.out", stagger: 0.08 }, "-=1.0")
          .to(".h-type", { width: "auto", duration: 1.2, ease: "steps(38)" }, "-=0.6");
      };
      if (appState.ready) play();
      else window.addEventListener(READY_EVENT, play, { once: true });

      // Everything dissolves as the vortex pulls you in
      gsap.to(".h-word", {
        yPercent: -35,
        opacity: 0,
        ease: "none",
        scrollTrigger: { trigger: el, start: "top top", end: "65% top", scrub: true },
      });
      gsap.to(".h-top", {
        y: -80,
        opacity: 0,
        ease: "none",
        scrollTrigger: { trigger: el, start: "top top", end: "50% top", scrub: true },
      });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} id="top" className="relative h-[100svh] min-h-[620px] w-full overflow-hidden">
      {/* status line */}
      <div className="h-top absolute inset-x-0 top-24 px-5 font-mono text-[11px] uppercase tracking-[0.22em] sm:top-28 sm:px-10 sm:text-xs">
        <div className="h-fade flex items-center gap-2 text-bone/60">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-blood shadow-[0_0_10px_#ff1e2d]" />
          status:
          <span className="h-type inline-block overflow-hidden whitespace-nowrap align-bottom text-bone">
            <span className="text-blood">404</span> — boring websites not found
          </span>
        </div>
      </div>

      {/* vertical side text */}
      <div className="h-fade pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 font-jp text-2xl tracking-[0.4em] text-blood [writing-mode:vertical-rl] sm:right-10 sm:text-3xl">
        覚醒
      </div>

      {/* wordmark */}
      <div className="absolute inset-x-0 bottom-0 px-3 pb-3 sm:px-6 sm:pb-5">
        <div className="h-fade flex items-end justify-between px-2 pb-2 font-mono text-[10px] uppercase tracking-[0.25em] text-bone/50 sm:text-[11px]">
          <span>{site.role}</span>
          <span className="hidden sm:inline">( Scroll )</span>
          <span>@{site.handle}</span>
        </div>
        <h1 className="h-word flex justify-between whitespace-nowrap font-display text-[22.5vw] uppercase leading-[0.86] text-bone" aria-label="Obito.dev — freelance developer">
          {WORD.split("").map((c, i) => (
            <span key={i} className="inline-block overflow-hidden">
              <span className="h-char inline-block">{c}</span>
            </span>
          ))}
          <span className="inline-block overflow-hidden">
            <span className="h-char text-outline-blood inline-block">.DEV</span>
          </span>
        </h1>
      </div>
    </section>
  );
}
