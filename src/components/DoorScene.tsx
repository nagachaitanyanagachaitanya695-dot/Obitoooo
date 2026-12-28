"use client";

import { useEffect, useRef } from "react";
import DoorHero from "./DoorHero";

/**
 * The backdrop of the "tap to enter" door: a blood moon, broken gates, floating rocks and an
 * original cloaked figure reaching out. Layers sit at different depths and lean with the finger
 * or cursor. All SVG and CSS, so it draws on the first frame, before any script has loaded.
 */
const ROCKS: { x: string; y: string; s: number; d: number; r: number; t: number }[] = [
  { x: "8%", y: "18%", s: 46, d: 0.9, r: -12, t: 6.5 },
  { x: "80%", y: "14%", s: 30, d: 0.5, r: 18, t: 7.5 },
  { x: "86%", y: "44%", s: 58, d: 1.1, r: 8, t: 8 },
  { x: "4%", y: "52%", s: 34, d: 0.6, r: -24, t: 7 },
  { x: "22%", y: "34%", s: 20, d: 0.3, r: 30, t: 9 },
  { x: "68%", y: "30%", s: 18, d: 0.25, r: -6, t: 10 },
  { x: "58%", y: "62%", s: 24, d: 0.7, r: 40, t: 7.8 },
];

function Rock({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 60 50" width={size} height={size * 0.83} className="overflow-visible">
      <path d="M6 20 L18 4 L40 2 L56 16 L52 38 L30 48 L10 40 Z" fill="#0c070c" stroke="#ff2b3f" strokeWidth="1.2" strokeOpacity="0.55" />
      <path d="M18 4 L26 22 L40 2 M26 22 L10 40 M26 22 L52 38" fill="none" stroke="#2a1520" strokeWidth="1.2" />
      <path d="M6 20 L18 4 L40 2" fill="none" stroke="#ff6b7a" strokeWidth="1.4" strokeOpacity="0.6" />
    </svg>
  );
}

function Torii({ broken = false }: { broken?: boolean }) {
  return (
    <svg viewBox="0 0 160 200" className="h-full w-full overflow-visible" preserveAspectRatio="xMidYMax meet">
      <g fill="#07040a" stroke="#ff2b3f" strokeOpacity="0.35" strokeWidth="1">
        <rect x="28" y="40" width="14" height="160" />
        <rect x="118" y={broken ? 90 : 40} width="14" height={broken ? 110 : 160} />
        <g transform={broken ? "rotate(9 80 40)" : undefined}>
          <path d="M4 34 Q80 16 156 34 L156 46 Q80 30 4 46 Z" />
          <rect x="16" y="62" width="128" height="10" />
        </g>
        <rect x="74" y="44" width="12" height="20" />
      </g>
    </svg>
  );
}

export default function DoorScene({ open }: { open: boolean }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const p = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e: PointerEvent) => {
      p.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      p.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    let raf = 0;
    const tick = () => {
      p.x += (p.tx - p.x) * 0.06;
      p.y += (p.ty - p.y) * 0.06;
      el.style.setProperty("--mx", p.x.toFixed(3));
      el.style.setProperty("--my", p.y.toFixed(3));
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <div ref={root} aria-hidden className={`door-scene pointer-events-none absolute inset-0 overflow-hidden ${open ? "is-open" : ""}`}>
      <div className="ds-sky absolute inset-0" />
      <div className="ds-layer ds-moon-wrap" style={{ ["--d" as string]: 0.15 }}>
        <div className="ds-moon">
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
            <g fill="#7a0a18" opacity="0.35">
              <circle cx="32" cy="30" r="9" />
              <circle cx="62" cy="58" r="13" />
              <circle cx="40" cy="70" r="6" />
              <circle cx="72" cy="28" r="5" />
              <circle cx="22" cy="56" r="4" />
            </g>
          </svg>
        </div>
      </div>

      <div className="ds-layer absolute inset-0" style={{ ["--d" as string]: 0.35 }}>
        <div className="ds-torii ds-torii-l"><Torii /></div>
        <div className="ds-torii ds-torii-r"><Torii broken /></div>
      </div>

      <div className="ds-layer absolute inset-0" style={{ ["--d" as string]: 0.6 }}>
        {ROCKS.map((r, i) => (
          <div key={i} className="ds-rock" style={{ left: r.x, top: r.y, ["--d" as string]: r.d, ["--r" as string]: `${r.r}deg`, ["--t" as string]: `${r.t}s` }}>
            <Rock size={r.s} />
          </div>
        ))}
      </div>

      <div className="ds-layer ds-hero-wrap" style={{ ["--d" as string]: 0.5 }}>
        <DoorHero className="ds-hero h-full w-full overflow-visible" />
      </div>

      <svg className="ds-ground absolute inset-x-0 bottom-0 w-full" viewBox="0 0 400 60" preserveAspectRatio="none">
        <path d="M0 60 L0 34 L60 26 L110 32 L150 18 L250 16 L300 28 L350 22 L400 30 L400 60 Z" fill="#050306" />
        <path d="M0 34 L60 26 L110 32 L150 18 L250 16 L300 28 L350 22 L400 30" fill="none" stroke="#ff2b3f" strokeOpacity="0.4" strokeWidth="0.8" />
      </svg>
      <div className="ds-scrim absolute inset-0" />
    </div>
  );
}
