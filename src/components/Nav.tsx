"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { useGo, linkHandler } from "@/lib/nav";
import { appState, READY_EVENT } from "@/lib/state";
import { site } from "@/content/site";
import Logo from "./Logo";
import RollText from "./RollText";
import SoundButton from "./SoundButton";
import { cartStore, useCart } from "@/lib/cart";
import CategoryBar from "./store/CategoryBar";
import { sceneState } from "./three/sceneState";

const LINKS = [
  { label: "Work", href: "/#projects" },
  { label: "Services", href: "/#services" },
  { label: "Pricing", href: "/#pricing" },
  { label: "Store", href: "/#store" },
  { label: "About", href: "/#about" },
  { label: "Contact", href: "/#contact", picker: true },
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

    // Hide on scroll down, show on scroll up. Away from the top it needs a dark base to stay readable
    let hidden = false;
    const base = (self: ScrollTrigger) => h.toggleAttribute("data-base", self.scroll() > 60);
    const st = ScrollTrigger.create({
      start: 0,
      end: "max",
      onRefresh: base,
      onUpdate: (self) => {
        base(self);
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

  useEffect(() => {
    sceneState.covered = open; // the menu fills the screen: nothing behind it needs drawing
  }, [open]);

  const goTo = useGo();
  const close = () => setOpen(false);
  const on = (l: { href: string; picker?: boolean }) => linkHandler(goTo, l.picker ? "#contact-picker" : l.href, close);

  return (
    <>
      <div
        ref={bar}
        className="fixed inset-x-0 top-0 z-[60] h-[2px] origin-left scale-x-0 bg-blood shadow-[0_0_12px_rgba(255,43,63,0.9)]"
      />

      <header ref={header} className="group/head fixed inset-x-0 top-0 z-50 px-5 pb-3 pt-4 before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:-z-10 before:h-[122%] before:bg-linear-to-b before:from-[rgb(4_2_8/0.96)] before:via-[rgb(4_2_8/0.88)] before:via-60% before:to-transparent before:opacity-0 before:transition-opacity before:duration-300 data-base:before:opacity-100 sm:px-10">
        <nav className="flex items-center justify-between">
          <a href="/" onClick={linkHandler(goTo, "/#top", close)} className="flex items-center gap-3" aria-label={`${site.domain}, home`}>
            <Logo size={34} />
            <span className="font-mono text-xs uppercase tracking-[0.25em] text-bone max-[359px]:tracking-[0.04em]">
              <RollText>{site.domain}</RollText>
            </span>
          </a>

          <ul className="hidden items-center gap-7 xl:flex 2xl:gap-9">
            {LINKS.map((l, i) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  onClick={on(l)}
                  className="whitespace-nowrap font-mono text-xs uppercase tracking-[0.2em] text-bone/90 transition-colors hover:text-bone focus-visible:text-bone"
                >
                  <span className="mr-1.5 text-blood">0{i + 1}</span>
                  <RollText>{l.label}</RollText>
                </a>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2">
            {/* no room for it in a phone's top row: there it hangs below, and stays while music plays */}
            <SoundButton className="max-sm:absolute max-sm:right-5 max-sm:top-full max-sm:mt-1 max-sm:group-data-base/head:not-aria-pressed:hidden" />
            <button
              onClick={() => cartStore.setOpen(true)}
              className="relative flex h-11 items-center gap-2 rounded-full border border-bone/35 px-4 font-mono text-xs uppercase tracking-[0.2em] text-bone transition-colors hover:border-bone"
            >
              Cart{" "}
              <span className={`grid h-5 min-w-5 place-items-center rounded-full px-1 text-[11px] ${count ? "bg-blood text-ink" : "bg-bone/10 text-bone/85"}`}>{count}</span>
              <span className="sr-only">{count === 1 ? "item" : "items"}, open</span>
            </button>
            <a
              href="/#book"
              onClick={linkHandler(goTo, "/#book", close)}
              className="hidden whitespace-nowrap rounded-full bg-bone px-5 py-3 font-mono text-xs uppercase tracking-[0.2em] text-ink transition-colors hover:bg-blood md:inline-block"
            >
              <RollText>Start a project</RollText>
            </a>
          <button
              onClick={() => setOpen((v) => !v)}
              className="relative z-[70] flex h-11 w-11 flex-col items-center justify-center gap-1.5 rounded-full border border-bone/35 xl:hidden"
              aria-label="Toggle menu"
              aria-expanded={open}
            >
              <span className={`block h-px w-5 bg-bone transition-transform duration-500 ${open ? "translate-y-[3.5px] rotate-45" : ""}`} />
              <span className={`block h-px w-5 bg-bone transition-transform duration-500 ${open ? "-translate-y-[3.5px] -rotate-45" : ""}`} />
            </button>
          </div>
        </nav>
        <CategoryBar />
      </header>

      {/* Mobile menu */}
      <div
        className={`menu fixed inset-0 z-[55] flex flex-col justify-between overflow-y-auto bg-blood px-6 pb-10 pt-28 text-ink xl:hidden ${open ? "open" : ""}`}
        aria-hidden={!open}
        inert={!open}
      >
        <ul className="space-y-1">
          {[...LINKS, { label: "Start a project", href: "/#book" }].map((l, i) => (
            <li key={l.href + l.label} className="overflow-hidden">
              <a
                href={l.href}
                onClick={on(l)}
                className="menu-link block font-display text-[clamp(2.8rem,13vw,4.5rem)] uppercase leading-[1.05]"
                style={{ transitionDelay: open ? `${0.25 + i * 0.07}s` : "0s" }}
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <SoundButton label className="self-start" />
        <a href={site.instagram} target="_blank" rel="noreferrer" className="font-mono text-sm uppercase tracking-[0.2em]">
          Instagram — @{site.handle}
        </a>
      </div>
    </>
  );
}
