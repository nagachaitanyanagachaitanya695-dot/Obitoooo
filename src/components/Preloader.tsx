"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import EyeMark from "./EyeMark";
import { appState, READY_EVENT, SCENE_READY_EVENT } from "@/lib/state";

export default function Preloader() {
  const root = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const q = gsap.utils.selector(el);
    const numEl = q(".pl-count")[0] as HTMLElement;
    const counter = { v: 0 };
    const render = () => {
      numEl.textContent = String(Math.round(counter.v)).padStart(3, "0");
    };

    const announce = () => {
      appState.ready = true;
      window.dispatchEvent(new Event(READY_EVENT));
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      announce();
      const id = requestAnimationFrame(() => setDone(true));
      return () => cancelAnimationFrame(id);
    }

    let sceneReady = appState.sceneReady;
    const onScene = () => (sceneReady = true);
    window.addEventListener(SCENE_READY_EVENT, onScene);

    let outro: gsap.core.Timeline | null = null;
    let raf = 0;

    const finish = () => {
      outro = gsap
        .timeline({ onComplete: () => setDone(true) })
        .to(counter, { v: 100, duration: 0.25, ease: "power2.out", onUpdate: render })
        .to(q(".pl-center"), { scale: 1.5, opacity: 0, duration: 0.45, ease: "power3.in" }, "+=0.05")
        .to(q(".pl-line"), { scaleX: 1, duration: 0.35, ease: "power3.inOut" }, "<0.1")
        .add(announce)
        .to(q(".pl-top"), { yPercent: -100, duration: 0.9, ease: "expo.inOut" }, "<0.15")
        .to(q(".pl-bottom"), { yPercent: 100, duration: 0.9, ease: "expo.inOut" }, "<")
        .to(q(".pl-line"), { opacity: 0, duration: 0.5 }, "<0.35");
    };

    const intro = gsap.to(counter, {
      v: 90,
      duration: 0.9,
      ease: "power1.inOut",
      onUpdate: render,
      onComplete: () => {
        const start = performance.now();
        const wait = () => {
          if (sceneReady || performance.now() - start > 1200) finish();
          else {
            // keep the number moving while the 3D scene finishes loading
            counter.v = 90 + 9 * Math.min(1, (performance.now() - start) / 1200);
            render();
            raf = requestAnimationFrame(wait);
          }
        };
        wait();
      },
    });

    return () => {
      intro.kill();
      outro?.kill();
      cancelAnimationFrame(raf);
      window.removeEventListener(SCENE_READY_EVENT, onScene);
    };
  }, []);

  if (done) return null;

  return (
    <div ref={root} className="fixed inset-0 z-[100]" aria-hidden>
      <div className="pl-top absolute inset-x-0 top-0 h-1/2 bg-ink" />
      <div className="pl-bottom absolute inset-x-0 bottom-0 h-1/2 bg-ink" />
      <div className="pl-line absolute inset-x-0 top-1/2 h-px -translate-y-1/2 scale-x-0 bg-blood shadow-[0_0_30px_4px_rgba(255,43,63,0.8)]" />

      <div className="pl-center absolute inset-0 flex flex-col items-center justify-center gap-6">
        <EyeMark spin="fast" className="h-16 w-16 drop-shadow-[0_0_25px_rgba(255,43,63,0.7)]" />
        <div className="font-mono text-[10px] tracking-[0.5em] text-bone/50">AWAKENING</div>
        <div className="pl-count font-display text-7xl leading-none text-bone sm:text-8xl">000</div>
      </div>

      <div className="absolute bottom-6 left-6 font-mono text-[10px] tracking-[0.3em] text-bone/40 sm:left-10">
        OBITO.DEV
      </div>
      <div className="absolute bottom-6 right-6 font-jp text-sm text-blood/70 sm:right-10">覚醒</div>
    </div>
  );
}
