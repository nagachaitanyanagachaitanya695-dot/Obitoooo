"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { scrollToTarget } from "@/lib/lenis";
import { openContact } from "@/lib/contact";
import { appState, READY_EVENT } from "@/lib/state";
import { site } from "@/content/site";
import Logo from "./Logo";
import RollText from "./RollText";
import { cartStore, useCart } from "@/lib/cart";

const LINKS = [
  { label: "Work", href: "#work" },
  { label: "Shop", href: "#shop" },
  { label: "Ads", href: "#ads" },
  { label: "Book", href: "#book" },
  { label: "Contact us", href: "#contact" },
];

export default function Nav() {
  const header = useRef<HTMLElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const cart = useCart();
  const count = Object.values(cart).reduce((a, b) => a + b, 0);

  useEffect(() => {
    const h = header.current!;
    gsap.set(h, { yPercent: -120, opacity: 0 });
    const show = () => gsap.to(h, { yPercent: 0, opacity: 1, duration: 1.1, delay: 0.9, ease: "expo.out" });
    if (appState.ready) show();
    else window.addEventListener(READY_EVENT, show, { once: true });

    // Hide on scroll down, show on scroll up
    let hidden = false;
    const st = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => {
        if (!appState.ready) return;
        const down = self.direction === 1 && self.scroll() > 200;
        if (down !== hidden) {
          hidden = down;
          gsap.to(h, { yPercent: down ? -120 : 0, duration: 0.6, ease: "power3.out" });
        }
        if (bar.current) bar.current.style.transform = `scaleX(${self.progress})`;
      },
    });

    return () => {
      window.removeEventListener(READY_EVENT, show);
      st.kill();
    };
  }, []);

  const go = (e: React.MouseEvent, href: string) => {
    e.preventDefault();
    setOpen(false);
    if (href === "#contact") openContact();
    else scrollToTarget(href);
  };

  return (
    <>
      <div
        ref={bar}
        className="fixed inset-x-0 top-0 z-[60] h-[2px] origin-left scale-x-0 bg-blood shadow-[0_0_12px_rgba(255,43,63,0.9)]"
      />

      <header ref={header} className="fixed inset-x-0 top-0 z-50 px-5 py-5 sm:px-10">
        <nav className="flex items-center justify-between">
          <a href="#top" onClick={(e) => go(e, "#top")} className="flex items-center gap-3" aria-label="Back to top">
            <Logo size={34} />
            <span className="font-mono text-xs uppercase tracking-[0.25em] text-bone">
              <RollText>{site.domain}</RollText>
            </span>
          </a>

          <ul className="hidden items-center gap-9 md:flex">
            {LINKS.map((l, i) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  onClick={(e) => go(e, l.href)}
                  className="font-mono text-xs uppercase tracking-[0.2em] text-bone/70 transition-colors hover:text-bone"
                >
                  <span className="mr-1.5 text-blood">0{i + 1}</span>
                  <RollText>{l.label}</RollText>
                </a>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2">
            <button
              onClick={() => cartStore.setOpen(true)}
              className="relative flex h-11 items-center gap-2 rounded-full border border-bone/20 px-4 font-mono text-xs uppercase tracking-[0.2em] text-bone transition-colors hover:border-bone"
              aria-label={`Open cart (${count} items)`}
            >
              Cart
              <span className={`grid h-5 min-w-5 place-items-center rounded-full px-1 text-[10px] ${count ? "bg-blood text-ink" : "bg-bone/10 text-bone/60"}`}>{count}</span>
            </button>
            <a
              href="#book"
              onClick={(e) => go(e, "#book")}
              className="hidden rounded-full bg-bone px-5 py-3 font-mono text-xs uppercase tracking-[0.2em] text-ink transition-colors hover:bg-blood md:inline-block"
            >
              <RollText>Book a site</RollText>
            </a>
          <button
              onClick={() => setOpen((v) => !v)}
              className="relative z-[70] flex h-11 w-11 flex-col items-center justify-center gap-1.5 rounded-full border border-bone/20 md:hidden"
              aria-label="Toggle menu"
              aria-expanded={open}
            >
              <span className={`block h-px w-5 bg-bone transition-transform duration-500 ${open ? "translate-y-[3.5px] rotate-45" : ""}`} />
              <span className={`block h-px w-5 bg-bone transition-transform duration-500 ${open ? "-translate-y-[3.5px] -rotate-45" : ""}`} />
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile menu */}
      <div className={`menu fixed inset-0 z-[55] flex flex-col justify-between bg-blood px-6 pb-10 pt-28 text-ink md:hidden ${open ? "open" : ""}`}>
        <ul className="space-y-1">
          {LINKS.map((l, i) => (
            <li key={l.href} className="overflow-hidden">
              <a
                href={l.href}
                onClick={(e) => go(e, l.href)}
                className="menu-link block font-display text-7xl uppercase leading-[1.05]"
                style={{ transitionDelay: open ? `${0.25 + i * 0.07}s` : "0s" }}
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <a href={site.instagram} target="_blank" rel="noreferrer" className="font-mono text-sm uppercase tracking-[0.2em]">
          Instagram — @{site.handle}
        </a>
      </div>
    </>
  );
}
