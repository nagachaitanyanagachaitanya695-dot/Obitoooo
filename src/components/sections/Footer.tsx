"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { scrollToTarget } from "@/lib/lenis";
import { site } from "@/content/site";
import { linkHandler, useGo } from "@/lib/nav";
import RollText from "../RollText";
import { channels } from "@/lib/contact";

const COLUMNS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Studio",
    links: [
      { label: "Services", href: "/#services" },
      { label: "Process", href: "/#process" },
      { label: "Pricing", href: "/#pricing" },
      { label: "About", href: "/#about" },
      { label: "FAQ", href: "/#faq" },
    ],
  },
  {
    title: "Work",
    links: [
      { label: "Projects", href: "/#projects" },
      { label: "Shop", href: "/#shop" },
      { label: "Ads", href: "/#ads" },
      { label: "Start a project", href: "/#book" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms & Conditions", href: "/terms" },
      { label: "Refunds & Cancellation", href: "/refunds" },
    ],
  },
];

export default function Footer() {
  const root = useRef<HTMLElement>(null);
  const go = useGo();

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
    <footer ref={root} className="relative z-10 overflow-hidden border-t border-bone/10 bg-ink/85 px-5 pt-16 backdrop-blur-sm sm:px-10">
      <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr_1fr]">
        <div>
          <div className="font-display text-3xl uppercase leading-none">{site.name}</div>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-bone/60">
            Independent creative technology studio. Cinematic 3D websites, e-commerce, branding and ads, designed and built by {site.name}.
          </p>
          <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.2em] text-bone/45">Replies within a day · India · Remote worldwide</p>
        </div>

        {COLUMNS.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <div className="font-mono text-[11px] uppercase tracking-[0.25em] text-blood">{c.title}</div>
            <ul className="mt-4 space-y-2.5 font-mono text-xs uppercase tracking-[0.18em]">
              {c.links.map((l) => (
                <li key={l.href}>
                  <a href={l.href} onClick={linkHandler(go, l.href)} className="text-bone/70 transition-colors hover:text-bone">
                    <RollText>{l.label}</RollText>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.25em] text-blood">Contact</div>
          <ul className="mt-4 space-y-2.5 font-mono text-xs uppercase tracking-[0.18em]">
            {channels.map((c) => (
              <li key={c.id}>
                <a
                  href={c.href}
                  target={c.external ? "_blank" : undefined}
                  rel={c.external ? "noopener noreferrer" : undefined}
                  className="text-bone/70 transition-colors hover:text-blood"
                >
                  <RollText>{`${c.label} ↗`}</RollText>
                </a>
              </li>
            ))}
            <li className="pt-1 normal-case tracking-[0.1em] text-bone/45">@{site.handle}</li>
          </ul>
          <button
            onClick={() => scrollToTarget(0)}
            className="mt-6 font-mono text-xs uppercase tracking-[0.18em] text-bone/70 transition-colors hover:text-bone"
          >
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

      <div className="flex flex-col justify-between gap-2 border-t border-bone/10 py-6 font-mono text-[10px] uppercase tracking-[0.2em] text-bone/45 sm:flex-row">
        <span>
          © {new Date().getFullYear()} {site.name}. All rights reserved.
        </span>
        <span>
          Designed &amp; built by {site.name} <span className="font-jp text-blood">覚醒</span>
        </span>
      </div>
    </footer>
  );
}
