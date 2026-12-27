"use client";

import { Fragment, useEffect, useRef, type CSSProperties } from "react";
import { gsap } from "@/lib/gsap";
import { manifesto } from "@/content/site";
import Chapter from "./Chapter";

/**
 * Pinned manifesto: the screen holds still while each line takes over in turn.
 * The section is tall; its content is sticky, and one scrubbed timeline swaps the lines.
 */
export default function Manifesto() {
  const root = useRef<HTMLElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!;
    const ctx = gsap.context(() => {
      const lines = gsap.utils.toArray<HTMLElement>(".m-line");
      gsap.set(".m-word", { yPercent: 110, opacity: 0 });

      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.6,
          onUpdate: (self) => {
            const i = Math.min(lines.length, Math.floor(self.progress * lines.length) + 1);
            if (counter.current) counter.current.textContent = String(i).padStart(2, "0");
            if (bar.current) bar.current.style.transform = `scaleX(${self.progress})`;
          },
        },
      });

      lines.forEach((line, i) => {
        const words = line.querySelectorAll(".m-word");
        tl.to(words, { yPercent: 0, opacity: 1, duration: 1, stagger: 0.06 }, i * 3);
        tl.fromTo(line, { scale: 0.94 }, { scale: 1, duration: 2.6, ease: "none" }, i * 3);
        if (i < lines.length - 1) {
          tl.to(words, { yPercent: -110, opacity: 0, duration: 0.8, stagger: 0.03, ease: "power3.in" }, i * 3 + 2.2);
        }
      });
      tl.to({}, { duration: 0.6 }); // hold the last line
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} id="manifesto" className="relative h-[calc(var(--n)*52svh+50svh)] md:h-[calc(var(--n)*90svh+60svh)]" style={{ "--n": manifesto.length } as CSSProperties}>
      <div className="sticky top-0 flex h-[100svh] flex-col justify-between overflow-hidden bg-[radial-gradient(ellipse_80%_40%_at_50%_52%,rgb(5_2_10/0.6),rgb(5_2_10/0.36)_60%,transparent)] px-5 pb-8 pt-28 sm:px-10">
        <Chapter n={1} name="Manifesto" />

        <div className="relative grid flex-1 place-items-center">
          {manifesto.map((l, i) => (
            <p
              key={i}
              className={`m-line absolute text-center [text-shadow:0_0_40px_rgba(2,1,3,0.95)] ${
                l.big
                  ? "max-w-[min(16ch,74vw)] font-display text-[clamp(3rem,8.6vw,8.6rem)] uppercase leading-[0.92]"
                  : "max-w-[min(26ch,74vw)] text-[clamp(1.7rem,4.2vw,3.6rem)] font-medium leading-[1.12] tracking-tight text-bone/90"
              }`}
            >
              {l.text.split(" ").map((w, j) => (
                <Fragment key={j}>
                  <span className="inline-block overflow-hidden pb-[0.08em] align-bottom">
                    <span
                      className={`m-word inline-block ${
                        l.accent && w.toLowerCase().includes(l.accent.toLowerCase()) ? "text-blood" : ""
                      }`}
                    >
                      {w}
                    </span>
                  </span>{" "}
                </Fragment>
              ))}
            </p>
          ))}
        </div>

        <div className="flex items-center gap-4 font-mono text-[11px] uppercase tracking-[0.25em] text-ash">
          <span>
            <span ref={counter} className="text-bone">01</span> / {String(manifesto.length).padStart(2, "0")}
          </span>
          <div className="h-px flex-1 bg-bone/10">
            <div ref={bar} className="h-px origin-left scale-x-0 bg-blood" />
          </div>
          <span className="hidden sm:inline">Keep scrolling</span>
        </div>
      </div>
    </section>
  );
}
