"use client";

import { ReactNode, useRef } from "react";

/** Card that tilts in 3D towards the cursor, with a moving light sheen. */
export default function Tilt({ children, className = "", max = 10 }: { children: ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || e.pointerType === "touch") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--rx", `${(0.5 - y) * max}deg`);
    el.style.setProperty("--ry", `${(x - 0.5) * max}deg`);
    el.style.setProperty("--mx", `${x * 100}%`);
    el.style.setProperty("--my", `${y * 100}%`);
  };
  const leave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  };
  return (
    <div className="[perspective:1000px]">
      <div ref={ref} onPointerMove={move} onPointerLeave={leave} className={`tilt relative ${className}`}>
        {children}
        <div className="tilt-sheen pointer-events-none absolute inset-0 rounded-[inherit]" />
      </div>
    </div>
  );
}
