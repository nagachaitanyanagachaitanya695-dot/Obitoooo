"use client";

import { useEffect } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";

/**
 * Cinematic depth for whole chapters: each [data-fx] block tips in from below in 3D,
 * then sinks back into the dark (scale down, tilt, fade) as it scrolls away.
 */
export default function ScrollFX() {
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const blocks = gsap.utils.toArray<HTMLElement>("[data-fx]");
      blocks.forEach((el) => {
        const inner = el.firstElementChild as HTMLElement | null;
        if (!inner) return;
        gsap.set(el, { perspective: 1400 });
        gsap.fromTo(
          inner,
          { rotateX: 9, y: 120, scale: 0.94, opacity: 0.25, transformOrigin: "50% 0%" },
          {
            rotateX: 0,
            y: 0,
            scale: 1,
            opacity: 1,
            ease: "none",
            scrollTrigger: { trigger: el, start: "top bottom", end: "top 35%", scrub: 0.8 },
          },
        );
        gsap.to(inner, {
          rotateX: -6,
          scale: 0.94,
          opacity: 0.35,
          transformOrigin: "50% 100%",
          ease: "none",
          immediateRender: false,
          scrollTrigger: { trigger: el, start: "bottom 40%", end: "bottom top", scrub: 0.8 },
        });
      });
      ScrollTrigger.refresh();
    });
    return () => mm.revert();
  }, []);
  return null;
}
