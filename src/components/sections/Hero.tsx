"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { scrollToTarget } from "@/lib/lenis";
import { useNewYear } from "@/lib/season";
import { appState, READY_EVENT } from "@/lib/state";
import Magnetic from "../Magnetic";
import NewYearCard from "../festive/NewYearCard";
import Santa from "../festive/Santa";
import { DealLink } from "../store/Deals";
import { sideways } from "../three/hands";

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const party = useNewYear();
  useEffect(() => sideways(root.current!), []); // turns the castle

  useEffect(() => {
    const el = root.current!;
    const ctx = gsap.context(() => {
      gsap.set(".h-line", { yPercent: 115 });
      gsap.set(".h-fade", { opacity: 0, y: 24 });

      const play = () => {
        gsap
          .timeline({ delay: 0.5 })
          .to(".h-line", { yPercent: 0, duration: 1.4, ease: "expo.out", stagger: 0.09 })
          .to(".h-fade", { opacity: 1, y: 0, duration: 1.1, ease: "power3.out", stagger: 0.08 }, "-=1.0");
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
          <div className="h-fade mb-4 max-w-[27rem]">
            <NewYearCard />
          </div>
        ) : (
          <DealLink className="h-fade mb-5 flex min-h-10 w-fit lg:hidden" />
        )}
        {/* a soft dark patch travels with the headline, so it stays readable when a lit room turns behind it */}
        <h1
          className="relative isolate mt-5 w-fit group-data-party/hero:max-sm:mt-3.5 [text-shadow:0_2px_16px_rgb(8_3_14/0.75)] before:pointer-events-none before:absolute before:-bottom-[22%] before:-left-[30%] before:-right-[16%] before:-top-[6%] before:-z-10 before:bg-[radial-gradient(closest-side,rgb(8_3_14/0.78),rgb(8_3_14/0.55)_60%,transparent)] sm:mt-[5vh]"
          aria-label="Crafting the extraordinary."
        >
          <span className="block overflow-hidden">
            <span className="h-line block font-display text-[clamp(3.6rem,10vw,10.5rem)] uppercase leading-[0.88]">Crafting</span>
          </span>
          <span className="block overflow-hidden">
            <span className="h-line block pb-[0.2em] font-serif text-[clamp(3.8rem,10.5vw,11rem)] italic leading-[0.9] text-bone/90">
              the <span data-coat="extraordinary." className="text-gradient -ml-[0.1em] pl-[0.1em] pr-[0.08em]">extraordinary.</span>
            </span>
          </span>
        </h1>
      </div>

      <div className="h-bottom absolute inset-x-0 bottom-0 flex flex-col gap-8 px-5 pb-8 sm:px-10 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-md">
          <div className="h-fade flex flex-wrap items-center gap-3">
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
            <Link
              href="/shop"
              className="btn-shine whitespace-nowrap rounded-full border border-ember bg-ember px-5 py-3.5 font-mono text-xs font-medium uppercase tracking-[0.12em] max-[374px]:px-4 max-[374px]:tracking-[0.05em] text-ink sm:px-6 sm:tracking-[0.18em] shadow-[0_0_40px_rgba(255,154,69,0.45)]"
            >
              Visit shop
            </Link>
          </div>
        </div>

      </div>

      {/* Scroll indicator */}
      <div className="h-fade pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 text-bone/70 sm:bottom-5">
        <div className="h-4 w-px animate-bounce bg-current" style={{ animationDuration: "2s" }} />
      </div>
    </section>
  );
}
