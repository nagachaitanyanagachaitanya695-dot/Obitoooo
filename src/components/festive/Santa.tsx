"use client";

import "./festive.css";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { deals } from "@/content/deals";
import { toast } from "@/lib/cart";
import { appState, READY_EVENT } from "@/lib/state";
import { CONTROLS } from "../three/hands";

/** The sleigh as a film of ten pictures: the reindeer gallop, he waves. */
export function Sleigh({ sizes, onLoad }: { sizes: string; onLoad?: () => void }) {
  const set = (type: string) => `/newyear/santa-s.${type} 520w, /newyear/santa-l.${type} 920w`;
  return (
    <div className="ny-run">
      <picture>
        <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
        <img src="/newyear/santa-s.webp" srcSet={set("webp")} sizes={sizes} alt="" width={920} height={5200} loading={onLoad ? "eager" : "lazy"} decoding="async" onLoad={onLoad && ((e) => void e.currentTarget.decode().then(onLoad, onLoad))} />
      </picture>
    </div>
  );
}

type Gift = { id: number; x: number; y: number; kind: number; away: number; turn: number; wait: number };

/** Santa flies through the castle on the first screen. Whoever taps him gets presents. */
export default function Santa() {
  const [here, setHere] = useState(false);
  const [off, setOff] = useState(false);
  const [gifts, setGifts] = useState<Gift[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const flight = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // his pictures come after everything the page itself needs, and he takes off when they are there
    let t = 0;
    const soon = () => (t = window.setTimeout(() => setHere(true), 1200));
    if (appState.ready) soon();
    else window.addEventListener(READY_EVENT, soon, { once: true });
    let id = 0;
    const tap = (e: MouseEvent) => {
      const r = box.current?.getBoundingClientRect();
      if (!r || (e.target instanceof Element && e.target.closest(CONTROLS))) return;
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      setGifts((g) => [...g.slice(-6), ...[0, 1, 2].map((kind) => ({ id: ++id, x: r.left + r.width * 0.78, y: r.top + r.height * 0.5, kind, away: (kind - 1) * 90 + (id % 5) * 9, turn: 220 + kind * 130, wait: kind * 0.13 }))]);
      toast(`Presents! ${deals.newYear.percent}% off is already in your prices`);
    };
    window.addEventListener("click", tap);
    return () => {
      clearTimeout(t);
      window.removeEventListener(READY_EVENT, soon);
      window.removeEventListener("click", tap);
    };
  }, []);

  // he starts and lands out of sight, so it is the first screen that decides if he flies
  useEffect(() => {
    const el = flight.current;
    const stage = el?.closest("section");
    if (!el || !stage) return;
    const seen = new IntersectionObserver(([e]) => (el.style.animationPlayState = e.isIntersecting ? "" : "paused"));
    seen.observe(stage);
    return () => seen.disconnect();
  }, [here]);

  if (!here) return null;
  return (
    <div aria-hidden>
      <div ref={flight} data-own-loop className={`ny-flight ${off ? "ny-go" : ""}`}>
        <div className="ny-bob" ref={box}>
          <span className="ny-dust" />
          <Sleigh sizes="(min-width: 860px) 33rem, 62vw" onLoad={() => setOff(true)} />
        </div>
      </div>
      {gifts.map((g) => (
        <span
          key={g.id}
          className="ny-gift"
          onAnimationEnd={() => setGifts((all) => all.filter((x) => x.id !== g.id))}
          style={{ left: g.x, top: g.y, "--kind": g.kind, "--x": `${g.away}px`, "--turn": `${g.turn}deg`, "--wait": `${g.wait}s` } as CSSProperties}
        />
      ))}
    </div>
  );
}
