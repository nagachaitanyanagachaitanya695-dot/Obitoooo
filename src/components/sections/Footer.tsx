"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { scrollToTarget } from "@/lib/lenis";
import { site } from "@/content/site";
import RollText from "../RollText";
import { channels } from "@/lib/contact";

const LINKS = [
  { label: "Work", href: "#work" },
  { label: "Shop", href: "#shop" },
  { label: "Ads", href: "#ads" },
  { label: "Book", href: "#book" },
  { label: "Contact", href: "#contact" },
];

export default function Footer() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".f-char", {
        yPercent: 100,
        ease: "none",
        stagger: 0.05,
        scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom bottom", scrub: 0.8 },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <footer ref={root} className="relative overflow-hidden border-t border-bone/10 bg-ink/80 px-5 pt-14 backdrop-blur-sm sm:px-10">
      <div className="grid gap-10 font-mono text-xs uppercase tracking-[0.2em] sm:grid-cols-3">
        <div className="text-bone/50">
          {site.domain} — {site.role}
          <br />
          Websites · Web apps · 3D
        </div>
        <ul className="space-y-2">
          {LINKS.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToTarget(l.href);
                }}
                className="text-bone/70 hover:text-bone"
              >
                <RollText>{l.label}</RollText>
              </a>
            </li>
          ))}
        </ul>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          {channels.map((c) => (
            <a
              key={c.id}
              href={c.href}
              target={c.external ? "_blank" : undefined}
              rel={c.external ? "noreferrer" : undefined}
              className="text-bone/70 hover:text-blood"
            >
              <RollText>{`${c.label} ↗`}</RollText>
            </a>
          ))}
          <button onClick={() => scrollToTarget(0)} className="uppercase text-bone/70 hover:text-bone">
            <RollText>Back to top ↑</RollText>
          </button>
        </div>
      </div>

      <div className="mt-16 flex justify-between overflow-hidden font-display text-[21.5vw] uppercase leading-[0.8]" aria-hidden>
        {"OBITO.DEV".split("").map((c, i) => (
          <span key={i} className={`f-char inline-block ${c === "." || i > 5 ? "text-outline-blood" : "text-outline"}`}>
            {c}
          </span>
        ))}
      </div>

      <div className="flex flex-col justify-between gap-2 border-t border-bone/10 py-6 font-mono text-[10px] uppercase tracking-[0.2em] text-bone/40 sm:flex-row">
        <span>© {new Date().getFullYear()} {site.name}. All rights reserved.</span>
        <span>
          Designed &amp; built by {site.name} <span className="font-jp text-blood">覚醒</span>
        </span>
      </div>
    </footer>
  );
}
