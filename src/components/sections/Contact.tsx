"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { site } from "@/content/site";
import Magnetic from "../Magnetic";
import RollText from "../RollText";

const LINES = ["Have an idea?", "Let's make it", "legendary."];

export default function Contact() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top 55%" } });
      tl.from(".c-line", { yPercent: 115, duration: 1.4, ease: "expo.out", stagger: 0.1 })
        .from(".c-btn", { scale: 0, rotate: -90, duration: 1.2, ease: "back.out(1.6)" }, "-=0.9")
        .from(".c-meta", { y: 30, opacity: 0, duration: 1, ease: "power3.out", stagger: 0.08 }, "-=0.8");
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={root}
      id="contact"
      className="relative flex min-h-[100svh] flex-col items-center justify-center px-5 py-32 text-center sm:px-10"
    >
      <div className="c-meta mb-8 font-mono text-[11px] uppercase tracking-[0.3em] text-ash">
        <span className="text-blood">( 05 )</span> Contact
      </div>

      <h2 className="font-display text-[clamp(3.4rem,11vw,11.5rem)] uppercase leading-[0.88] [text-shadow:0_0_40px_rgba(5,3,5,0.9)]">
        {LINES.map((l, i) => (
          <span key={l} className="block overflow-hidden">
            <span className={`c-line block ${i === 2 ? "text-blood" : ""}`}>{l}</span>
          </span>
        ))}
      </h2>

      <p className="c-meta mx-auto mt-8 max-w-md text-bone/70">
        Websites, web apps, 3D experiences. Tell me what you&apos;re building and let&apos;s bring it to life.
      </p>

      <div className="mt-12">
        <Magnetic strength={0.45}>
          <a
            href={site.instagramDM}
            target="_blank"
            rel="noreferrer"
            data-cursor="DM"
            className="c-btn grid h-40 w-40 place-items-center rounded-full bg-blood font-display text-2xl uppercase leading-tight text-ink shadow-[0_0_80px_rgba(255,30,45,0.45)] transition-shadow hover:shadow-[0_0_120px_rgba(255,30,45,0.8)] sm:h-48 sm:w-48"
          >
            <span>
              Let&apos;s
              <br />
              talk ↗
            </span>
          </a>
        </Magnetic>
      </div>

      <div className="mt-14 flex flex-col items-center gap-3 font-mono text-sm uppercase tracking-[0.2em] sm:flex-row sm:gap-10">
        <a href={site.instagram} target="_blank" rel="noreferrer" className="c-meta text-bone/80 hover:text-blood">
          <RollText>{`Instagram — @${site.handle}`}</RollText>
        </a>
        {site.email && (
          <a href={`mailto:${site.email}`} className="c-meta text-bone/80 hover:text-blood">
            <RollText>{site.email}</RollText>
          </a>
        )}
      </div>
    </section>
  );
}
