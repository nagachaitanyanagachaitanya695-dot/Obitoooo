"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { scrollToTarget } from "@/lib/lenis";
import { useNewYear } from "@/lib/season";
import { appState, READY_EVENT } from "@/lib/state";
import { site } from "@/content/site";
import { offer, priceNow } from "@/content/store";
import { money } from "@/lib/cart-text";
import Magnetic from "../Magnetic";
import NewYearCard from "../festive/NewYearCard";
import Santa from "../festive/Santa";
import { DealLink } from "../store/Deals";
import { sideways } from "../three/hands";
import EyeMark from "../EyeMark";

/** What the 3D behind the page answers to. */
const Hint = ({ className }: { className: string }) => (
  <p aria-hidden className={`h-fade pointer-events-none w-fit rounded-2xl bg-[rgb(8_3_14/0.5)] font-mono text-[11px] uppercase leading-5 tracking-[0.14em] text-bone shadow-[0_0_14px_12px_rgb(8_3_14/0.5)] [text-shadow:0_0_8px_#000,0_0_3px_#000] ${className}`}>
    <span className="text-ember">
      <span className="pointer-fine:hidden">Tap</span>
      <span className="hidden pointer-fine:inline">Click</span>
    </span>{" "}
    to strike
    <br />
    <span className="text-ember">Drag</span> to turn gravity
  </p>
);

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const party = useNewYear();
  useEffect(() => sideways(root.current!), []); // turns the castle

  useEffect(() => {
    const el = root.current!;
    const ctx = gsap.context(() => {
      gsap.set(".h-line", { yPercent: 115 });
      gsap.set(".h-fade", { opacity: 0, y: 24 });
      gsap.set(".h-card", { opacity: 0, y: 40, rotateX: -18 });
      gsap.set(".h-type", { clipPath: "inset(0 100% 0 0)" });

      const play = () => {
        gsap
          .timeline({ delay: 0.5 })
          .to(".h-line", { yPercent: 0, duration: 1.4, ease: "expo.out", stagger: 0.09 })
          .to(".h-fade", { opacity: 1, y: 0, duration: 1.1, ease: "power3.out", stagger: 0.08 }, "-=1.0")
          .to(".h-card", { opacity: 1, y: 0, rotateX: 0, duration: 1.3, ease: "expo.out", stagger: 0.12 }, "-=0.9")
          .to(".h-type", { clipPath: "inset(0 0% 0 0)", duration: 1.2, ease: "steps(32)" }, "-=0.8");
      };
      if (appState.ready) play();
      else window.addEventListener(READY_EVENT, play, { once: true });

      // The katana slashes on scroll: a red cut draws across, and the hero splits along it
      const tl = gsap.timeline({
        scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: 0.5 },
      });
      tl.to(".slash-line", { scaleX: 1, duration: 0.22, ease: "power2.in" }, 0.08)
        .to(".h-top", { x: -60, y: -90, rotate: -2, opacity: 0, duration: 0.45, ease: "power2.in" }, 0.3)
        .to(".h-bottom", { x: 60, y: 90, rotate: 2, opacity: 0, duration: 0.45, ease: "power2.in" }, 0.3)
        .to(".slash-svg", { opacity: 0, duration: 0.2 }, 0.6);
    }, el);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const h = root.current?.querySelector<HTMLElement>("h1");
    if (!h || window.matchMedia("(pointer: coarse)").matches) return;
    const rx = gsap.quickTo(h, "rotationX", { duration: 0.9, ease: "power3.out" });
    const ry = gsap.quickTo(h, "rotationY", { duration: 0.9, ease: "power3.out" });
    const move = (e: PointerEvent) => {
      if (window.scrollY > window.innerHeight * 0.6) return;
      rx((0.5 - e.clientY / window.innerHeight) * 16);
      ry((e.clientX / window.innerWidth - 0.5) * 22);
    };
    const leave = () => {
      rx(0);
      ry(0);
    };
    window.addEventListener("pointermove", move);
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <section ref={root} id="top" data-party={party || undefined} className="group/hero relative h-[100svh] min-h-[640px] w-full overflow-hidden [perspective:1200px]">
      {/* the cut: a red line slices diagonally across the hero */}
      <div className="slash-svg pointer-events-none absolute inset-0 z-20 overflow-hidden" aria-hidden>
        <div className="absolute left-[-10%] top-[70%] w-[130%]" style={{ transform: "rotate(-17deg)", transformOrigin: "0 50%" }}>
          <div className="slash-line h-[3px] w-full origin-left scale-x-0 bg-blood shadow-[0_0_18px_4px_rgba(255,43,63,0.8)]" />
        </div>
      </div>

      {party && <Santa />}

      <div className="h-top absolute inset-x-0 top-0 px-5 pt-[8.6rem] sm:px-10 sm:pt-[9.6rem] group-data-party/hero:max-sm:pt-[8.1rem]">
        {party ? (
          <div className="h-fade mb-4 max-w-[30rem] lg:absolute lg:right-10 lg:top-[8.7rem] lg:mb-0 lg:w-[min(29.5vw,33rem)] lg:max-w-none">
            <NewYearCard />
          </div>
        ) : (
          <DealLink className="h-fade mb-5 flex min-h-10 w-fit lg:hidden" />
        )}
        <div className="h-fade flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-bone/85 sm:text-xs group-data-party/hero:max-lg:[@media(max-height:780px)]:hidden">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-blood shadow-[0_0_10px_#ff2b3f]" />
          <span className="hidden sm:inline">status:</span>
          <span className="h-type inline-block whitespace-nowrap text-bone">
            <span className="text-blood">404</span> — boring websites not found
          </span>
        </div>

        {/* a soft dark patch travels with the headline, so it stays readable when a lit room turns behind it */}
        <h1
          className="relative isolate mt-5 w-fit group-data-party/hero:max-sm:mt-3.5 [text-shadow:0_2px_16px_rgb(8_3_14/0.75)] before:pointer-events-none before:absolute before:-bottom-[22%] before:-left-[30%] before:-right-[16%] before:-top-[6%] before:-z-10 before:bg-[radial-gradient(closest-side,rgb(8_3_14/0.78),rgb(8_3_14/0.55)_60%,transparent)] sm:mt-[5vh]"
          aria-label="Crafting the extraordinary."
        >
          <span className="block overflow-hidden">
            <span className="h-line block font-display text-[clamp(3.6rem,10vw,10.5rem)] uppercase leading-[0.88] group-data-party/hero:max-sm:[@media(max-height:780px)]:text-[clamp(2.9rem,14.5vw,3.3rem)]">Crafting</span>
          </span>
          <span className="block overflow-hidden">
            <span className="h-line block pb-[0.2em] font-serif text-[clamp(3.8rem,10.5vw,11rem)] italic leading-[0.9] text-bone/90 group-data-party/hero:max-sm:[@media(max-height:780px)]:text-[clamp(3.1rem,15.4vw,3.5rem)]">
              the <span data-coat="extraordinary." className="text-gradient -ml-[0.1em] pl-[0.1em] pr-[0.08em]">extraordinary.</span>
            </span>
          </span>
        </h1>
      </div>

      <div className="h-bottom absolute inset-x-0 bottom-0 flex flex-col gap-8 px-5 pb-8 sm:px-10 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-md">
          {/* What the 3D answers to: above the words, well away from the buttons */}
          <Hint className="mb-9 ml-auto text-right lg:hidden [@media(max-height:700px)]:hidden group-data-party/hero:[@media(max-height:800px)]:hidden" />
          <p className="h-fade rounded-3xl bg-black/45 text-base leading-relaxed text-bone shadow-[0_0_28px_22px_rgb(0_0_0/0.45)] sm:text-lg group-data-party/hero:max-sm:[@media(max-height:780px)]:text-[0.94rem] group-data-party/hero:max-sm:[@media(max-height:780px)]:leading-normal">
            A creative technology studio. Cinematic 3D websites, e-commerce, branding and ads that stop the scroll — designed &amp; built by {site.name}.
          </p>
          <div className="h-fade mt-6 flex flex-wrap items-center gap-3">
            <Magnetic strength={0.3}>
              <a
                href="#book"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToTarget("#book");
                }}
                className="inline-block whitespace-nowrap rounded-full border border-bone/40 bg-[rgb(8_3_14/0.5)] px-5 py-3.5 font-mono text-xs uppercase tracking-[0.12em] max-[374px]:px-4 max-[374px]:tracking-[0.05em] text-bone transition-colors hover:border-bone sm:px-6 sm:tracking-[0.18em]"
              >
                Start a project →
              </a>
            </Magnetic>
            <a
              href="#store"
              onClick={(e) => {
                e.preventDefault();
                scrollToTarget("#store");
              }}
              className="btn-shine whitespace-nowrap rounded-full border border-ember bg-ember px-5 py-3.5 font-mono text-xs font-medium uppercase tracking-[0.12em] max-[374px]:px-4 max-[374px]:tracking-[0.05em] text-ink sm:px-6 sm:tracking-[0.18em] shadow-[0_0_40px_rgba(255,154,69,0.45)]"
            >
              Visit shop
            </a>
          </div>
        </div>

        <div className="hidden gap-3 lg:flex">
          {[
            { k: "Pricing", v: `From ${money(priceNow(offer("web-launch")!, party)).replace("₹", "₹\u200a")}`, d: "Fixed quotes, clear terms", href: "#pricing" },
            { k: "Store", v: "One cart", d: "Buy anything, order on WhatsApp", href: "#store" },
          ].map((c) => (
            <a
              key={c.k}
              href={c.href}
              onClick={(e) => {
                e.preventDefault();
                scrollToTarget(c.href);
              }}
              data-cursor="GO"
              className="h-card glass group w-44 rounded-2xl p-4 transition-transform duration-500 hover:-translate-y-2"
            >
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.2em] text-ash">
                {c.k}
                <EyeMark className="h-4 w-4 opacity-70 transition-transform duration-700 group-hover:rotate-180" />
              </div>
              <div className="mt-6 whitespace-nowrap font-serif text-3xl italic leading-none text-bone">{c.v}</div>
              <div className="mt-2 text-xs leading-snug text-bone/85">{c.d}</div>
            </a>
          ))}
        </div>
      </div>

      <div className="h-fade pointer-events-none absolute right-5 top-[57%] group-data-party/hero:max-lg:hidden -translate-y-1/2 lg:top-1/2 font-jp text-2xl tracking-[0.4em] [@media(max-height:700px)]:hidden text-blood [writing-mode:vertical-rl] sm:right-10 sm:text-3xl">
        一閃
      </div>

      <Hint className="absolute bottom-16 left-1/2 hidden -translate-x-1/2 text-center lg:block" />

      {/* Scroll indicator */}
      <div className="h-fade pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 text-bone/70 sm:bottom-5">
        <span className="hidden font-mono text-[8px] uppercase tracking-[0.3em] sm:block">Scroll</span>
        <div className="h-4 w-px animate-bounce bg-current" style={{ animationDuration: "2s" }} />
      </div>
    </section>
  );
}
