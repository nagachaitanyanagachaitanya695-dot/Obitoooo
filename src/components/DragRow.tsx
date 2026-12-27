"use client";

import { useEffect, useRef, type HTMLAttributes } from "react";

/**
 * Something wider than the screen, like a price table. A browser that may scroll it takes every slanted swipe
 * for the table and lets the page stand still, as if it were stuck. So on touch screens the browser only
 * scrolls the page, and a swipe that starts sideways moves the table from here.
 */
export default function DragRow({ className = "", ...rest }: HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    let on = false;
    let mine = false;
    let x = 0;
    let from = { x: 0, y: 0 };
    let speed = 0;
    let id = 0;
    const down = (e: PointerEvent) => {
      cancelAnimationFrame(id);
      on = e.pointerType !== "mouse" && e.isPrimary;
      mine = false;
      from = { x: (x = e.clientX), y: e.clientY };
      speed = 0;
    };
    const move = (e: PointerEvent) => {
      if (!on) return;
      if (!mine) {
        const dx = Math.abs(e.clientX - from.x);
        const dy = Math.abs(e.clientY - from.y);
        if (dx + dy < 8) return;
        mine = dx > dy;
        if (!mine) return void (on = false);
      }
      const d = x - e.clientX;
      x = e.clientX;
      speed = speed * 0.4 + d * 0.6;
      el.scrollLeft += d;
    };
    const glide = () => {
      speed *= 0.94;
      el.scrollLeft += speed;
      if (Math.abs(speed) > 0.4) id = requestAnimationFrame(glide);
    };
    const up = () => {
      if (on) glide();
      on = false;
    };
    const lost = () => (on = false); // the page scrolls: the finger is not ours any more
    el.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    window.addEventListener("pointercancel", lost, { passive: true });
    return () => {
      cancelAnimationFrame(id);
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", lost);
    };
  }, []);
  return <div ref={ref} data-own-drag className={`touch-pan-y overflow-x-auto overflow-y-hidden pointer-coarse:overflow-x-hidden ${className}`} {...rest} />;
}
