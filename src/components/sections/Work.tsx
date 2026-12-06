"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { projects } from "@/content/site";
import EyeMark from "../EyeMark";

/** Generative cover art per project (pure CSS, no images needed). */
function Art({ i }: { i: number }) {
  const common = "absolute inset-[-10%]";
  if (i === 0)
    return (
      <div
        className={common}
        style={{
          background:
            "radial-gradient(circle at 50% 50%, #050305 0 7%, transparent 7.5%), repeating-conic-gradient(from 0deg at 50% 50%, #ff1e2d 0deg 6deg, #1a0306 6deg 24deg), #050305",
          maskImage: "radial-gradient(circle at 50% 50%, black 30%, transparent 62%)",
        }}
      />
    );
  if (i === 1)
    return (
      <div
        className={common}
        style={{
          background:
            "radial-gradient(40% 50% at 30% 40%, #ff5a1f 0%, transparent 70%), radial-gradient(35% 45% at 70% 65%, #ff1e2d 0%, transparent 70%), linear-gradient(transparent 0 calc(100% - 1px), rgb(255 255 255 / 0.06) 0) 0 0 / 100% 40px, linear-gradient(90deg, transparent 0 calc(100% - 1px), rgb(255 255 255 / 0.06) 0) 0 0 / 40px 100%, #0d0503",
        }}
      />
    );
  if (i === 2)
    return (
      <div
        className={common}
        style={{
          background:
            "linear-gradient(to top, #ff1e2d 0 35%, transparent 35%) 12% 100% / 6% 55% no-repeat, linear-gradient(to top, #9b0a14 0 60%, transparent 60%) 24% 100% / 6% 70% no-repeat, linear-gradient(to top, #ff1e2d 0 80%, transparent 80%) 36% 100% / 6% 62% no-repeat, linear-gradient(to top, #efe9e4 0 50%, transparent 50%) 48% 100% / 6% 75% no-repeat, linear-gradient(to top, #9b0a14 0 90%, transparent 90%) 60% 100% / 6% 58% no-repeat, linear-gradient(to top, #ff1e2d 0 70%, transparent 70%) 72% 100% / 6% 80% no-repeat, radial-gradient(60% 60% at 70% 20%, #2a0710, transparent), #08040a",
        }}
      />
    );
  return (
    <div className={`${common} grid place-items-center`} style={{ background: "radial-gradient(circle at 50% 50%, #3a0710, #050305 65%)" }}>
      <EyeMark spin="slow" className="h-[46%] w-[46%] drop-shadow-[0_0_60px_rgba(255,30,45,0.6)]" />
    </div>
  );
}

export default function Work() {
  const root = useRef<HTMLElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 768px)", () => {
        const track = root.current!.querySelector<HTMLElement>(".w-track")!;
        const dist = () => track.scrollWidth - window.innerWidth;
        const tween = gsap.to(track, {
          x: () => -dist(),
          ease: "none",
          scrollTrigger: {
            trigger: ".w-pin",
            start: "top top",
            end: () => "+=" + dist(),
            pin: true,
            scrub: 1,
            invalidateOnRefresh: true,
            anticipatePin: 1,
            onUpdate: (self) => {
              if (bar.current) bar.current.style.transform = `scaleX(${self.progress})`;
              if (count.current)
                count.current.textContent = String(
                  Math.min(projects.length, Math.floor(self.progress * projects.length) + 1),
                ).padStart(2, "0");
            },
          },
        });
        gsap.utils.toArray<HTMLElement>(".w-art").forEach((art) => {
          gsap.fromTo(
            art,
            { xPercent: -6, scale: 1.15 },
            {
              xPercent: 6,
              scale: 1,
              ease: "none",
              scrollTrigger: { trigger: art, containerAnimation: tween, start: "left right", end: "right left", scrub: true },
            },
          );
        });
      });
      mm.add("(max-width: 767px)", () => {
        gsap.utils.toArray<HTMLElement>(".w-card").forEach((card) => {
          gsap.from(card, { y: 80, opacity: 0, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: card, start: "top 88%" } });
        });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} id="work" className="relative">
      <div className="w-pin flex flex-col justify-center overflow-hidden py-24 md:h-screen md:py-0">
        <div className="mb-10 flex items-end justify-between px-5 sm:px-10 md:mb-12">
          <div>
            <div className="mb-4 font-mono text-[11px] uppercase tracking-[0.3em] text-ash">
              <span className="text-blood">( 03 )</span> Selected work
            </div>
            <h2 className="font-display text-[clamp(3rem,8vw,8rem)] uppercase leading-[0.85]">
              Work <span className="text-outline">&amp; Lab</span>
            </h2>
          </div>
          <div className="hidden text-right font-mono text-xs uppercase tracking-[0.2em] text-bone/50 md:block">
            <span ref={count} className="text-bone">01</span> / {String(projects.length).padStart(2, "0")}
            <div className="mt-1 text-[10px] text-ash">Concepts &amp; experiments</div>
          </div>
        </div>

        <div className="w-track flex flex-col gap-14 px-5 sm:px-10 md:w-max md:flex-row md:gap-[4vw] md:pr-[12vw]">
          {projects.map((p, i) => (
            <article key={p.title} className="w-card group md:w-[44vw] lg:w-[40vw]" data-cursor="SOON">
              <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-bone/10 bg-ink-2">
                <div className="w-art absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-105">
                  <Art i={i} />
                </div>
                <div className="absolute inset-x-0 top-0 flex items-center gap-1.5 bg-gradient-to-b from-black/60 to-transparent px-4 py-3">
                  <span className="h-2 w-2 rounded-full bg-bone/30" />
                  <span className="h-2 w-2 rounded-full bg-bone/30" />
                  <span className="h-2 w-2 rounded-full bg-bone/30" />
                  <span className="ml-3 font-mono text-[10px] tracking-wider text-bone/50">
                    {p.title.toLowerCase().replace(/\s+/g, "")}.app
                  </span>
                </div>
                <span className="absolute bottom-4 left-4 rounded-full border border-bone/20 bg-black/40 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-bone/80 backdrop-blur">
                  Concept
                </span>
                <span className="absolute bottom-2 right-4 font-display text-6xl text-bone/15">0{i + 1}</span>
              </div>
              <div className="mt-5 flex items-end justify-between gap-4">
                <h3 className="font-display text-3xl uppercase sm:text-4xl">{p.title}</h3>
                <div className="text-right font-mono text-[11px] uppercase tracking-[0.15em] text-bone/50">
                  {p.category}
                  <br />
                  {p.year}
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="mx-5 mt-12 hidden h-px bg-bone/10 sm:mx-10 md:block">
          <div ref={bar} className="h-full origin-left scale-x-0 bg-blood" />
        </div>
      </div>
    </section>
  );
}
