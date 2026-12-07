"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { getLenis } from "@/lib/lenis";

const WORDS = ["3D Websites", "New Drops", "Cinematic Ads", "Web Apps", "Motion", "E-commerce"];

function Row({ red, words }: { red?: boolean; words: string[] }) {
  // Content is repeated twice so the track can wrap seamlessly at -50%.
  const items = [...words, ...words, ...words, ...words];
  return (
    <>
      {items.map((w, i) => (
        <span key={i} className="flex shrink-0 items-center gap-6 px-6">
          <span
            className={`font-display text-[clamp(2.2rem,5.5vw,4.6rem)] uppercase leading-none ${
              red ? "text-ink" : i % 2 ? "text-outline" : "text-bone"
            }`}
          >
            {w}
          </span>
          <span className={`text-2xl ${red ? "text-ink/70" : "text-blood"}`}>✦</span>
        </span>
      ))}
    </>
  );
}

/**
 * Two crossing kinetic bands. They always drift, speed up and skew with scroll velocity,
 * and reverse direction when you scroll back up.
 */
export default function Band({ reverse = false }: { reverse?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const a = useRef<HTMLDivElement>(null);
  const b = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!;
    let xa = 0,
      xb = -25,
      dir = reverse ? -1 : 1,
      skew = 0,
      visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { rootMargin: "200px" });
    io.observe(el);
    const tick = (_t: number, dtMs: number) => {
      if (!visible) return;
      const v = getLenis()?.velocity ?? 0;
      if (Math.abs(v) > 0.5) dir = (v > 0 ? 1 : -1) * (reverse ? -1 : 1);
      const speed = (1.2 + Math.min(Math.abs(v) * 0.35, 14)) * (dtMs / 1000);
      xa = (((xa - speed * dir) % 50) - 50) % 50;
      xb = (((xb + speed * dir) % 50) - 50) % 50;
      skew += (Math.max(-14, Math.min(14, -v * 0.5)) - skew) * 0.12;
      if (a.current) a.current.style.transform = `translate3d(${xa}%,0,0)`;
      if (b.current) b.current.style.transform = `translate3d(${xb}%,0,0)`;
      el.style.setProperty("--skew", `${skew}deg`);
    };
    gsap.ticker.add(tick);

    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".band",
        { rotateX: 70, opacity: 0 },
        {
          rotateX: 0,
          opacity: 1,
          ease: "none",
          stagger: 0.1,
          scrollTrigger: { trigger: el, start: "top bottom", end: "center 60%", scrub: 0.6 },
        },
      );
    }, el);
    return () => {
      gsap.ticker.remove(tick);
      io.disconnect();
      ctx.revert();
    };
  }, [reverse]);

  return (
    <div ref={root} aria-hidden className="pointer-events-none relative z-10 overflow-hidden py-20 [perspective:900px] sm:py-28">
      <div className="band band-red py-4" style={{ ["--tilt" as string]: "-4deg" }}>
        <div ref={a} className="band-track">
          <Row red words={WORDS} />
        </div>
      </div>
      <div
        className="band -mt-6 border-y border-bone/10 bg-ink/85 py-4 backdrop-blur-sm"
        style={{ ["--tilt" as string]: "3deg" }}
      >
        <div ref={b} className="band-track">
          <Row words={[...WORDS].reverse()} />
        </div>
      </div>
    </div>
  );
}
