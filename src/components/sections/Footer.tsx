"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { scrollToTarget } from "@/lib/lenis";
import { servicePages } from "@/content/services";
import { products, site } from "@/content/site";
import { linkHandler, useGo } from "@/lib/nav";
import RollText from "../RollText";
import { channels } from "@/lib/contact";

const SHOWN = ["flipper-zero", "flipper-one", "t-embed-cc1101", "m5-cardputer", "hak5-rubber-ducky"];
const COLUMNS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Services",
    links: [...servicePages.map((s) => ({ label: s.name, href: `/services/${s.slug}` })), { label: "Pricing", href: "/#pricing" }, { label: "Start a project", href: "/#book" }],
  },
  {
    title: "Shop",
    links: [
      { label: "All products", href: "/shop" },
      ...products.filter((p) => SHOWN.includes(p.id)).map((p) => ({ label: p.name.replace("LILYGO ", "").replace(" Plus", "").replace("M5Stack ", "").replace(" Kit", "").replace("Hak5 USB ", ""), href: `/shop/${p.id}` })),
    ],
  },
  {
    title: "Studio",
    links: [
      { label: "Projects", href: "/#projects" },
      { label: "Process", href: "/#process" },
      { label: "About", href: "/#about" },
      { label: "FAQ", href: "/#faq" },
      { label: "Guides", href: "/guides" },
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
    <footer ref={root} className="relative z-10 overflow-hidden border-t border-bone/20 bg-ink/85 px-5 pt-16 backdrop-blur-sm sm:px-10">
      <div className="grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-[1.4fr_1fr_1fr_0.9fr_1fr_0.9fr]">
        <div className="col-span-2 lg:col-span-1">
          <div className="font-display text-3xl uppercase leading-none">{site.brand}</div>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-bone/85">
            {site.brand}, or just {site.name}, is an independent creative technology studio from India: 3D websites, online stores, branding and ads, plus a shop for hacking and maker gadgets.
          </p>
          <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.2em] text-bone/80">Replies within a day · India · Remote worldwide</p>
        </div>

        {COLUMNS.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <div className="font-mono text-[11px] uppercase tracking-[0.25em] text-blood">{c.title}</div>
            <ul className="mt-4 space-y-2.5 font-mono text-xs uppercase tracking-[0.18em]">
              {c.links.map((l) => (
                <li key={l.href}>
                  <a href={l.href} onClick={linkHandler(go, l.href)} className="text-bone/90 transition-colors hover:text-bone">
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
                  className="text-bone/90 transition-colors hover:text-blood"
                >
                  <RollText>{`${c.label} ↗`}</RollText>
                </a>
              </li>
            ))}
            <li className="pt-1 normal-case tracking-[0.1em] text-bone/80">@{site.handle}</li>
          </ul>
          <button
            onClick={() => scrollToTarget(0)}
            className="mt-6 font-mono text-xs uppercase tracking-[0.18em] text-bone/90 transition-colors hover:text-bone"
          >
            <RollText>Back to top ↑</RollText>
          </button>
        </div>
      </div>

      <div className="mt-16 flex justify-between overflow-hidden font-display text-[21.5vw] uppercase leading-[0.8]" aria-hidden>
        {"KNC404".split("").map((c, i) => (
          <span key={i} className={`f-char inline-block ${i > 2 ? "text-outline-blood" : "text-outline"}`}>
            {c}
          </span>
        ))}
      </div>

      <div className="flex flex-col justify-between gap-2 border-t border-bone/20 py-6 font-mono text-[11px] uppercase tracking-[0.2em] text-bone/80 sm:flex-row">
        {/* on New Year's Eve the browser can be a year ahead of the ready-made page */}
        <span suppressHydrationWarning>
          © {new Date().getFullYear()} {site.name}. All rights reserved.
        </span>
        <span>
          Designed &amp; built by {site.name}
        </span>
      </div>
    </footer>
  );
}
