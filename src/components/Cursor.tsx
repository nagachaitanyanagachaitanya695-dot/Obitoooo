"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";

export default function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    const d = dot.current!;
    const r = ring.current!;
    const l = label.current!;
    document.documentElement.classList.add("has-cursor");

    gsap.set([d, r, l], { xPercent: -50, yPercent: -50 });
    const dx = gsap.quickTo(d, "x", { duration: 0.1, ease: "power3" });
    const dy = gsap.quickTo(d, "y", { duration: 0.1, ease: "power3" });
    const rx = gsap.quickTo(r, "x", { duration: 0.5, ease: "power3" });
    const ry = gsap.quickTo(r, "y", { duration: 0.5, ease: "power3" });
    const lx = gsap.quickTo(l, "x", { duration: 0.5, ease: "power3" });
    const ly = gsap.quickTo(l, "y", { duration: 0.5, ease: "power3" });

    let shown = false;
    const move = (e: PointerEvent) => {
      if (!shown) {
        gsap.to([d, r], { opacity: 1, duration: 0.3 });
        shown = true;
      }
      dx(e.clientX); dy(e.clientY);
      rx(e.clientX); ry(e.clientY);
      lx(e.clientX); ly(e.clientY);
    };

    const over = (e: PointerEvent) => {
      const target = (e.target as Element | null)?.closest<HTMLElement>("a, button, [data-cursor]");
      const text = target?.dataset.cursor ?? "";
      if (target) {
        l.textContent = text;
        gsap.to(r, {
          scale: text ? 2.6 : 1.8,
          backgroundColor: text ? "rgba(255,30,45,1)" : "rgba(255,30,45,0.12)",
          borderColor: "rgba(255,30,45,1)",
          duration: 0.4,
        });
        gsap.to(d, { scale: 0, duration: 0.3 });
        gsap.to(l, { opacity: text ? 1 : 0, duration: 0.3 });
      } else {
        gsap.to(r, { scale: 1, backgroundColor: "rgba(255,30,45,0)", borderColor: "rgba(255,30,45,0.7)", duration: 0.4 });
        gsap.to(d, { scale: 1, duration: 0.3 });
        gsap.to(l, { opacity: 0, duration: 0.2 });
      }
    };

    const leave = () => gsap.to([d, r, l], { opacity: 0, duration: 0.3, onComplete: () => { shown = false; } });

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerover", over);
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerover", over);
      document.documentElement.removeEventListener("pointerleave", leave);
      document.documentElement.classList.remove("has-cursor");
    };
  }, []);

  return (
    <>
      <div
        ref={ring}
        className="pointer-events-none fixed left-0 top-0 z-[95] h-10 w-10 rounded-full border border-blood/70 opacity-0"
      />
      <div
        ref={label}
        className="pointer-events-none fixed left-0 top-0 z-[96] font-mono text-[10px] font-semibold tracking-[0.2em] text-ink opacity-0"
      />
      <div
        ref={dot}
        className="pointer-events-none fixed left-0 top-0 z-[96] h-1.5 w-1.5 rounded-full bg-blood opacity-0"
      />
    </>
  );
}
