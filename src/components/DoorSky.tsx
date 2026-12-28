"use client";

import { useEffect, useRef } from "react";

/**
 * Red embers drifting through 3D space behind the "tap to enter" door.
 * A plain 2D canvas with a perspective projection: a few dozen dots, no WebGL,
 * so it costs nothing next to the main scene that loads at the same time.
 * When the door opens the embers rush past the viewer for a moment.
 */
export default function DoorSky({ open }: { open: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const openRef = useRef(open);
  useEffect(() => {
    openRef.current = open;
  }, [open]);

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let w = 0;
    let h = 0;
    const resize = () => {
      w = c.clientWidth;
      h = c.clientHeight;
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    // Fewer embers on small screens
    const count = w < 640 ? 70 : 110;
    const DEPTH = 1000;
    type P = { x: number; y: number; z: number; r: number; white: boolean; px: number; py: number };
    const spawn = (p: Partial<P> = {}, far = false): P => ({
      x: (Math.random() - 0.5) * 1600,
      y: (Math.random() - 0.5) * 1600,
      z: far ? DEPTH : 60 + Math.random() * DEPTH,
      r: 0.8 + Math.random() * 1.8,
      white: Math.random() < 0.12,
      px: NaN,
      py: NaN,
      ...p,
    });
    const ps = Array.from({ length: count }, () => spawn());

    // The field leans a little toward the finger or cursor
    const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e: PointerEvent) => {
      tilt.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      tilt.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    let speed = 0.6;
    let spin = 0;
    let raf = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(50, now - last) / 16.67;
      last = now;
      const target = openRef.current ? 26 : 0.6;
      speed += (target - speed) * (openRef.current ? 0.12 : 0.05) * dt;
      spin += 0.0009 * dt;
      tilt.x += (tilt.tx - tilt.x) * 0.04 * dt;
      tilt.y += (tilt.ty - tilt.y) * 0.04 * dt;

      ctx.clearRect(0, 0, w, h);
      const cx = w / 2 - tilt.x * w * 0.06;
      const cy = h / 2 - tilt.y * h * 0.06;
      const focal = Math.max(w, h) * 0.55;
      const cos = Math.cos(spin);
      const sin = Math.sin(spin);
      const streak = speed > 3;

      for (const p of ps) {
        p.z -= speed * dt;
        if (p.z < 8) {
          Object.assign(p, spawn({}, true));
          continue;
        }
        const rx = p.x * cos - p.y * sin;
        const ry = p.x * sin + p.y * cos;
        const k = focal / p.z;
        const sx = cx + rx * k;
        const sy = cy + ry * k;
        if (sx < -40 || sx > w + 40 || sy < -40 || sy > h + 40) {
          Object.assign(p, spawn({}, true));
          continue;
        }
        const near = 1 - p.z / DEPTH;
        const alpha = Math.min(1, near * 1.3) * (p.white ? 0.55 : 0.85);
        const size = p.r * (0.4 + near * 2.2);
        const color = p.white ? `rgba(246,241,236,${alpha})` : `rgba(255,58,74,${alpha})`;

        if (streak && !Number.isNaN(p.px)) {
          ctx.strokeStyle = color;
          ctx.lineWidth = size;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(p.px, p.py);
          ctx.lineTo(sx, sy);
          ctx.stroke();
        } else {
          if (!p.white && near > 0.55) {
            // a soft glow only on the nearest embers
            ctx.fillStyle = `rgba(255,43,63,${alpha * 0.18})`;
            ctx.beginPath();
            ctx.arc(sx, sy, size * 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(sx, sy, size, 0, Math.PI * 2);
          ctx.fill();
        }
        p.px = sx;
        p.py = sy;
      }
      if (!still) raf = requestAnimationFrame(draw);
    };

    const onVisible = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !still) {
        last = performance.now();
        raf = requestAnimationFrame(draw);
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />;
}
