"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { site, type products } from "@/content/site";
import EyeMark from "./EyeMark";

type Product = (typeof products)[number];

/**
 * A product shown as a real 3D object. Without a photo it's a branded box; with one it's a
 * thick floating card. It turns on its own and can be dragged/flicked to spin (with inertia).
 */
export default function ProductBox({ p, interactive = true, size = 150 }: { p: Product; interactive?: boolean; size?: number }) {
  const stage = useRef<HTMLDivElement>(null);
  const obj = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = obj.current;
    const st = stage.current;
    if (!el || !st) return;
    let ry = -28 + (p.hue % 40),
      rx = -14,
      vy = 0,
      dragging = false,
      lastX = 0,
      lastY = 0,
      raf = 0;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!dragging) {
        vy *= 0.95;
        ry += vy + (interactive && !reduce ? 0.25 : 0);
        rx += (-14 - rx) * 0.04;
      }
      el.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
    };
    // out of sight it costs nothing
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) loop();
    });
    io.observe(st);
    if (!interactive) return () => (cancelAnimationFrame(raf), io.disconnect());

    const down = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      vy = 0;
      st.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX,
        dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      ry += dx * 0.6;
      rx = Math.max(-60, Math.min(40, rx - dy * 0.4));
      vy = dx * 0.6;
    };
    const up = () => (dragging = false);
    st.addEventListener("pointerdown", down);
    st.addEventListener("pointermove", move);
    st.addEventListener("pointerup", up);
    st.addEventListener("pointercancel", up);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      st.removeEventListener("pointerdown", down);
      st.removeEventListener("pointermove", move);
      st.removeEventListener("pointerup", up);
      st.removeEventListener("pointercancel", up);
    };
  }, [interactive, p.hue]);

  const w = size,
    h = p.image ? size * 1.25 : size * 1.15,
    d = p.image ? 10 : size * 0.6;
  const face = (hl: number) =>
    `linear-gradient(${135 + hl}deg, hsl(${p.hue} 85% ${14 + hl * 0.1}%), hsl(${p.hue} 90% 6%) 60%, #050103)`;
  const faces: { tf: string; fw: number; fh: number; bg: string; content?: React.ReactNode }[] = [
    {
      tf: `translateZ(${d / 2}px)`,
      fw: w,
      fh: h,
      bg: face(40),
      content: p.image ? (
        <Image src={p.image} alt={p.name} fill sizes={`${Math.ceil(size)}px`} loading="eager" className="object-cover" draggable={false} />
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-3">
          <EyeMark className="h-[38%] w-[38%] drop-shadow-[0_0_18px_rgba(255,43,63,0.7)]" />
          <span className="font-display text-[0.9em] uppercase tracking-[0.2em] text-bone/90">{p.name}</span>
        </div>
      ),
    },
    {
      tf: `rotateY(180deg) translateZ(${d / 2}px)`,
      fw: w,
      fh: h,
      bg: face(0),
      content: (
        <div className="flex h-full items-center justify-center font-display text-[1.4em] tracking-[0.15em] text-blood/80">KNC</div>
      ),
    },
    {
      tf: `rotateY(90deg) translateZ(${w / 2}px)`,
      fw: d,
      fh: h,
      bg: face(20),
      content: !p.image && (
        <div className="flex h-full items-center justify-center font-mono text-[0.55em] uppercase tracking-[0.4em] text-bone/80 [writing-mode:vertical-rl]">
          {site.domain}
        </div>
      ),
    },
    { tf: `rotateY(-90deg) translateZ(${w / 2}px)`, fw: d, fh: h, bg: face(-10) },
    { tf: `rotateX(90deg) translateZ(${h / 2}px)`, fw: w, fh: d, bg: face(60) },
    { tf: `rotateX(-90deg) translateZ(${h / 2}px)`, fw: w, fh: d, bg: "#020001" },
  ];

  return (
    <div
      ref={stage}
      className={`relative grid h-full w-full place-items-center [perspective:900px] ${interactive ? "cursor-grab touch-pan-y active:cursor-grabbing" : ""}`}
      data-cursor={interactive ? "SPIN" : undefined}
      style={{ fontSize: size / 9 }}
    >
      {/* floor glow */}
      <div
        className="pointer-events-none absolute bottom-[10%] left-1/2 h-[14%] w-[60%] -translate-x-1/2 rounded-[50%] blur-xl"
        style={{ background: `hsl(${p.hue} 100% 45% / 0.45)` }}
      />
      <div className="animate-[float-y_5s_ease-in-out_infinite]">
        <div ref={obj} className="relative [transform-style:preserve-3d]" style={{ width: w, height: h }}>
          {faces.map((f, i) => (
            <div
              key={i}
              className="absolute left-1/2 top-1/2 overflow-hidden border border-white/10 [backface-visibility:hidden]"
              style={{
                width: f.fw,
                height: f.fh,
                marginLeft: -f.fw / 2,
                marginTop: -f.fh / 2,
                transform: f.tf,
                background: f.bg,
                boxShadow: "inset 0 0 30px rgba(0,0,0,0.6)",
              }}
            >
              {f.content}
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,rgba(255,255,255,0.14),transparent_40%)]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
