"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { scrollToTarget } from "@/lib/lenis";
import { adServices } from "@/content/site";
import { money } from "@/lib/cart";
import Chapter from "./Chapter";
import Tilt from "../Tilt";

export const BOOK_EVENT = "obito:book";
export type BookingRequest = { service?: string; pkg?: string; note?: string };
export const requestBooking = (detail: BookingRequest) => {
  window.dispatchEvent(new CustomEvent(BOOK_EVENT, { detail }));
  scrollToTarget("#book");
};

/** Cinematic frame: letterbox bars, REC dot and a running timecode. */
function Frame({ children, label, ratio, bare = false }: { children: React.ReactNode; label: string; ratio: string; bare?: boolean }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-ink ${ratio}`}>
      {children}
      {bare ? (
        <div className="pointer-events-none absolute right-3 top-3 z-10 font-mono text-[9px] tracking-[0.2em] text-bone/60">{label}</div>
      ) : (<>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[9%] bg-black" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[9%] bg-black" />
      <div className="pointer-events-none absolute left-3 top-[11%] flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.2em] text-bone/70">
        <span className="h-1.5 w-1.5 rounded-full bg-blood" style={{ animation: "rec 1.2s steps(1) infinite" }} />
        rec
      </div>
      <div className="pointer-events-none absolute right-3 top-[11%] font-mono text-[9px] tracking-[0.2em] text-bone/50">{label}</div>
      <div className="pointer-events-none absolute inset-0 bg-white" style={{ animation: "flash 4s infinite" }} />
      </>)}
    </div>
  );
}

/** The real ad: autoplays muted while on screen, tap for sound. */
function AdVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { threshold: 0.35 });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return (
    <>
      <video
        ref={ref}
        className="absolute inset-0 h-full w-full object-cover"
        src="/ads/obito_ad_web.mp4"
        poster="/ads/obito_ad_poster.jpg"
        muted={muted}
        loop
        playsInline
        preload="metadata"
        aria-label="Obito brand ad: Cut through the noise"
      />
      <button
        onClick={() => setMuted((m) => !m)}
        data-cursor={muted ? "SOUND" : "MUTE"}
        className="absolute bottom-3 left-3 z-10 rounded-full bg-black/60 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-bone backdrop-blur"
        aria-label={muted ? "Turn sound on" : "Turn sound off"}
      >
        {muted ? "Sound off" : "Sound on"}
      </button>
    </>
  );
}

export default function Ads() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".a-line", { yPercent: 110, duration: 1.3, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: root.current, start: "top 75%" } });
      // the reel fans out like film frames as it scrolls into view
      gsap.from(".a-reel > *", {
        y: 160,
        rotate: (i: number) => [-8, 0, 8][i] ?? 0,
        opacity: 0,
        duration: 1.4,
        ease: "expo.out",
        stagger: 0.12,
        scrollTrigger: { trigger: ".a-reel", start: "top 85%" },
      });
      gsap.to(".a-reel", {
        yPercent: -8,
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true },
      });
      gsap.from(".a-svc", { y: 60, opacity: 0, duration: 1.1, ease: "power3.out", stagger: 0.08, scrollTrigger: { trigger: ".a-svcs", start: "top 85%" } });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} id="ads" className="relative overflow-hidden px-5 py-32 sm:px-10 sm:py-40">
      <Chapter n={6} name="Ads for brands" className="mb-8" />
      <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
        <h2 className="leading-[0.9]">
          <span className="block overflow-hidden">
            <span className="a-line block font-display text-[clamp(3.2rem,8.5vw,8.5rem)] uppercase">Ads that don&apos;t</span>
          </span>
          <span className="block overflow-hidden pb-[0.1em]">
            <span className="a-line block font-serif text-[clamp(3rem,8vw,8rem)] italic"><span className="text-gradient pr-[0.08em]">feel like ads.</span></span>
          </span>
        </h2>
        <p className="max-w-sm text-bone/65">
          I direct and build cinematic ads for brands: 3D, motion and kinetic type, made to stop thumbs mid-scroll.
        </p>
      </div>

      {/* showreel */}
      <div className="a-reel mt-16 grid items-center gap-5 md:grid-cols-[0.55fr_1.4fr_0.8fr]">
        <Frame label="REEL · 9:16" bare ratio="aspect-[9/16] mx-auto w-full max-w-[230px] md:max-w-[320px]">
          <AdVideo />
        </Frame>

        <Frame label="TRAILER · 16:9" ratio="aspect-video">
          <div className="absolute inset-0" style={{ background: "radial-gradient(60% 80% at 50% 50%, #2a0509, #020102 75%)" }}>
            <div className="absolute inset-0 grid place-items-center">
              <div className="relative overflow-hidden px-6 text-center">
                <div className="font-mono text-[10px] uppercase tracking-[0.5em] text-bone/50">this winter</div>
                <div className="mt-2 font-serif text-[clamp(2.4rem,6vw,5rem)] italic leading-none text-bone">Coming soon</div>
                <div className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent" style={{ animation: "sweep 3.5s ease-in-out infinite" }} />
              </div>
            </div>
            <div className="absolute bottom-[12%] left-1/2 h-px w-1/2 -translate-x-1/2 bg-gradient-to-r from-transparent via-blood to-transparent" />
          </div>
        </Frame>

        <Frame label="PRODUCT · 1:1" ratio="aspect-square">
          <div className="absolute inset-0 grid place-items-center [perspective:600px]" style={{ background: "radial-gradient(60% 60% at 50% 55%, #4a0a12, #020103 70%)" }}>
            <div className="relative h-24 w-24 [transform-style:preserve-3d]" style={{ animation: "cube 6s linear infinite" }}>
              {[
                "rotateY(0deg)",
                "rotateY(90deg)",
                "rotateY(180deg)",
                "rotateY(-90deg)",
                "rotateX(90deg)",
                "rotateX(-90deg)",
              ].map((r, k) => (
                <div
                  key={k}
                  className="absolute inset-0 grid place-items-center border border-blood/60 font-display text-sm uppercase text-bone"
                  style={{ transform: `${r} translateZ(48px)`, background: k % 2 ? "linear-gradient(135deg,#ff2b3f,#7a0710)" : "linear-gradient(135deg,#1a0c10,#3a0710)" }}
                >
                  {k % 2 ? "" : "BRAND"}
                </div>
              ))}
            </div>
            <div className="absolute bottom-[16%] h-3 w-28 rounded-[50%] bg-blood/40 blur-md" />
          </div>
        </Frame>
      </div>

      {/* services */}
      <div className="a-svcs mt-20 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {adServices.map((a) => (
          <div key={a.id} className="a-svc">
            <Tilt className="glass flex h-full flex-col rounded-3xl p-6" max={8}>
              <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-ash">{a.format}</div>
              <h3 className="mt-5 font-serif text-3xl italic leading-none">{a.title}</h3>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-bone/60">{a.desc}</p>
              <div className="mt-6 flex items-center justify-between">
                <span className="font-mono text-xs text-bone/70">from {money(a.from)}</span>
                <button
                  onClick={() => requestBooking({ service: "Ad / video", note: `Ad: ${a.title}` })}
                  data-cursor="ORDER"
                  className="rounded-full border border-blood px-4 py-2 font-mono text-[11px] uppercase tracking-[0.15em] text-blood transition-colors hover:bg-blood hover:text-ink"
                >
                  Order
                </button>
              </div>
            </Tilt>
          </div>
        ))}
      </div>
    </section>
  );
}
