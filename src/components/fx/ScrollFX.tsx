"use client";

import { useEffect } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";

/**
 * Cinematic depth for whole chapters: each [data-fx] block tips in from below in 3D,
 * then sinks back into the dark (scale down, tilt, fade) as it scrolls away.
 */
export default function ScrollFX() {
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const touch = window.matchMedia("(pointer: coarse)").matches;
      // Phones get lighter per-card entrances instead (below): tilting a section several screens tall is what stutters
      const blocks = touch ? [] : gsap.utils.toArray<HTMLElement>("[data-fx]");
      blocks.forEach((el) => {
        const inner = el.firstElementChild as HTMLElement | null;
        if (!inner) return;
        gsap.set(el, { perspective: 1400 });
        gsap.fromTo(
          inner,
          { rotateX: 5, y: 70, scale: 0.97, opacity: 0.55, transformOrigin: "50% 0%" },
          {
            rotateX: 0,
            y: 0,
            scale: 1,
            opacity: 1,
            ease: "none",
            scrollTrigger: { trigger: el, start: "top bottom", end: "top 55%", scrub: 1.2 },
          },
        );
        gsap.to(inner, {
          rotateX: -3,
          scale: 0.97,
          opacity: 0.7,
          transformOrigin: "50% 100%",
          ease: "none",
          immediateRender: false,
          scrollTrigger: { trigger: el, start: "bottom 25%", end: "bottom top", scrub: 1.2 },
        });
      });

      // Section titles drift a little slower than the page, for depth
      gsap.utils.toArray<HTMLElement>('main [id$="-title"]').forEach((el) => {
        gsap.fromTo(
          el,
          { y: 50 },
          { y: -50, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: 1.5 } },
        );
      });

      // Content leans with scroll speed and settles back when you stop
      // (touch screens skip it: transforming whole sections every frame makes phones stutter)
      const lean = touch
        ? []
        : [
            ...gsap.utils.toArray<HTMLElement>("[data-fx] > div"),
            ...gsap.utils.toArray<HTMLElement>("#about, #process, #faq"),
          ];
      const skewTo = lean.map((el) => gsap.quickTo(el, "skewY", { duration: 0.8, ease: "power3.out" }));
      const maxSkew = 3;
      const velo = ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: (self) => {
          const v = gsap.utils.clamp(-maxSkew, maxSkew, self.getVelocity() / -400);
          skewTo.forEach((to) => to(v));
        },
      });
      let settle = 0;
      const onStop = () => {
        clearTimeout(settle);
        settle = window.setTimeout(() => skewTo.forEach((to) => to(0)), 120);
      };
      window.addEventListener("scroll", onStop, { passive: true });

      // Each card swings into place as it enters the screen. These run on the compositor, so they
      // stay smooth even when the page is busy, and use translate/rotate/scale to stack with GSAP's transforms.
      const cards = touch
        ? gsap.utils.toArray<HTMLElement>(".sv-card, .s-card, .pr-step, .pc-pkg, .pc-fade, .ab-fade, .fq-item, .a-svc, .b-form")
        : [];
      const enter = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (!e.isIntersecting) return;
            enter.unobserve(e.target);
            // Lines of plain text just rise; only cards swing
            const text = e.target.matches(".fq-item, .ab-fade, .pc-fade");
            const side = text ? 0 : cards.indexOf(e.target as HTMLElement) % 2 ? 1 : -1;
            e.target.animate(
              [
                { translate: `${side * 28}px 70px`, rotate: `${side * 2.5}deg`, scale: text ? 1 : 0.92 },
                { translate: "0px 0px", rotate: "0deg", scale: 1 },
              ],
              { duration: 1000, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
            );
          });
        },
        { rootMargin: "0px 0px 40px 0px" },
      );
      cards.forEach((c) => enter.observe(c));

      // Looping glows and gradients only run while they are on screen
      const idle = new IntersectionObserver((entries) =>
        entries.forEach((e) => e.target.classList.toggle("anim-off", !e.isIntersecting)),
      );
      document.querySelectorAll(".text-gradient, .btn-glow, .btn-orb, .glow-border, .btn-shine").forEach((el) => idle.observe(el));

      // Thin crimson progress line along the top
      const bar = document.querySelector<HTMLElement>("[data-progress]");
      const prog = bar
        ? gsap.fromTo(bar, { scaleX: 0 }, { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.4 } })
        : null;

      // Smooth hover lift + crimson glow on buttons and cards. It animates the separate
      // `translate` property, so it stacks with magnetic buttons and the scroll tilt.
      const HOVER = "main a.rounded-full, main button.rounded-full, main a.rounded-2xl, main a.rounded-3xl, main .glass";
      const fine = window.matchMedia("(hover: hover)").matches;
      const anims = new WeakMap<Element, Animation>();
      const rest = new WeakMap<Element, { translate: string; boxShadow: string }>();
      const lift = (el: HTMLElement, on: boolean) => {
        if (!rest.has(el)) {
          const cs = getComputedStyle(el);
          rest.set(el, { translate: cs.translate === "none" ? "0px 0px" : cs.translate, boxShadow: cs.boxShadow });
        }
        const base = rest.get(el)!;
        const big = !el.classList.contains("rounded-full");
        const now = getComputedStyle(el);
        anims.get(el)?.cancel();
        const to = on
          ? { translate: big ? "0px -6px" : "0px -3px", boxShadow: big ? "0 30px 60px -30px rgba(224,21,43,0.5)" : "0 14px 36px -12px rgba(224,21,43,0.65)" }
          : base;
        const a = el.animate(
          [{ translate: now.translate === "none" ? "0px 0px" : now.translate, boxShadow: now.boxShadow }, to],
          { duration: on ? 600 : 800, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" },
        );
        // Once it has settled back, drop the animation so the element's own styles take over again
        if (!on) a.onfinish = () => a.cancel();
        anims.set(el, a);
      };
      const over = (e: PointerEvent) => {
        const el = (e.target as Element | null)?.closest<HTMLElement>(HOVER);
        if (!el || el.contains(e.relatedTarget as Node | null)) return;
        lift(el, true);
      };
      const out = (e: PointerEvent) => {
        const el = (e.target as Element | null)?.closest<HTMLElement>(HOVER);
        if (!el || el.contains(e.relatedTarget as Node | null)) return;
        lift(el, false);
      };
      if (fine) {
        document.addEventListener("pointerover", over);
        document.addEventListener("pointerout", out);
      }

      ScrollTrigger.refresh();
      return () => {
        document.removeEventListener("pointerover", over);
        document.removeEventListener("pointerout", out);
        enter.disconnect();
        idle.disconnect();
        velo.kill();
        prog?.scrollTrigger?.kill();
        window.removeEventListener("scroll", onStop);
        clearTimeout(settle);
      };
    });
    return () => mm.revert();
  }, []);
  return (
    <div
      data-progress
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-crimson shadow-[0_0_12px_rgba(224,21,43,0.8)]"
      style={{ transform: "scaleX(0)" }}
    />
  );
}
