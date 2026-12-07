"use client";

import { useEffect, useRef } from "react";

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&/<>*";

/** Text that decodes out of random glyphs — once when it scrolls in, and again on hover. */
export default function Scramble({ children, className = "" }: { children: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const final = children;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    const run = () => {
      cancelAnimationFrame(raf);
      let frame = 0;
      const total = final.length * 2 + 10;
      const loop = () => {
        let out = "";
        for (let i = 0; i < final.length; i++) {
          if (final[i] === " ") out += " ";
          else if (frame >= i * 2 + 8) out += final[i];
          else out += CHARS[(Math.random() * CHARS.length) | 0];
        }
        el.textContent = out;
        if (++frame <= total) raf = requestAnimationFrame(loop);
        else el.textContent = final;
      };
      loop();
    };

    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        run();
        io.disconnect();
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    el.addEventListener("pointerenter", run);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      el.removeEventListener("pointerenter", run);
      el.textContent = final;
    };
  }, [children]);

  return (
    <span ref={ref} className={className}>
      {children}
    </span>
  );
}
