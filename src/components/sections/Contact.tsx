"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { channels, openContact } from "@/lib/contact";
import ChannelIcon from "../ChannelIcon";
import Magnetic from "../Magnetic";
import Chapter from "./Chapter";

const LINES = ["Your website called.", "It's tired of being", "forgettable."];


export default function Contact() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top 55%" } });
      tl.from(".c-line", { yPercent: 115, duration: 1.4, ease: "expo.out", stagger: 0.1 })
        .from(".c-btn", { scale: 0, rotate: -90, duration: 1.2, ease: "back.out(1.6)" }, "-=0.9")
        .from(".c-meta", { y: 30, opacity: 0, duration: 1, ease: "power3.out", stagger: 0.08 }, "-=0.8")
        .from(".c-card", { y: 90, rotateX: -50, opacity: 0, duration: 1.3, ease: "expo.out", stagger: 0.09 }, "-=0.9");
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={root}
      id="contact"
      className="relative flex min-h-[100svh] flex-col items-center justify-center px-5 py-32 text-center sm:px-10"
    >
      <div className="c-meta mb-8">
        <Chapter n={13} name="Contact" />
      </div>

      <h2 className="font-display text-[clamp(2.6rem,9vw,9.5rem)] uppercase leading-[0.88] [text-shadow:0_0_40px_rgba(2,1,3,0.9)]">
        {LINES.map((l, i) => (
          <span key={l} className="block overflow-hidden">
            <span className={`c-line block ${i === 2 ? "text-gradient" : ""}`}>{l}</span>
          </span>
        ))}
      </h2>

      <p className="c-meta mx-auto mt-8 max-w-md text-bone/70">
        Tell me what you&apos;re building. Tap the orb, pick WhatsApp, Instagram or email. I reply to every message, usually within a day, with honest
        thoughts on scope, timeline and price.
      </p>

      <div className="mt-12">
        <Magnetic strength={0.45}>
          <button
            onClick={openContact}
            data-cursor="TALK"
            className="c-btn btn-orb relative grid h-40 w-40 place-items-center rounded-full font-display text-2xl uppercase leading-tight text-ink sm:h-48 sm:w-48"
          >
            <span>
              Contact
              <br />
              us ↗
            </span>
          </button>
        </Magnetic>
      </div>

      <div className="mt-14 flex items-start justify-center gap-6 [perspective:900px] sm:gap-10">
        {channels.map((c) => (
          <a
            key={c.id}
            href={c.href}
            target={c.external ? "_blank" : undefined}
            rel={c.external ? "noreferrer" : undefined}
            data-cursor="OPEN"
            aria-label={c.label}
            className="c-card group flex flex-col items-center gap-3"
          >
            <span className="relative grid h-16 w-16 place-items-center rounded-2xl border border-blood/40 bg-ink-2/80 text-blood shadow-[0_0_30px_-5px_rgba(255,43,63,0.5)] backdrop-blur-md transition-all duration-700 group-hover:-translate-y-2 group-hover:rotate-y-[360deg] group-hover:bg-blood group-hover:text-ink sm:h-20 sm:w-20">
              <ChannelIcon id={c.id} className="h-7 w-7 sm:h-9 sm:w-9" />
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-bone/60 transition-colors group-hover:text-bone">
              {c.label}
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
