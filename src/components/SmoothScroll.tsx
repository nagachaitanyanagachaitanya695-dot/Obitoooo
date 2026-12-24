"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { setLenis } from "@/lib/lenis";
import { appState, READY_EVENT } from "@/lib/state";

export default function SmoothScroll() {
  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);

    const onReadyRefresh = () => ScrollTrigger.refresh();

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      window.addEventListener(READY_EVENT, onReadyRefresh);
      return () => window.removeEventListener(READY_EVENT, onReadyRefresh);
    }

    const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true });
    setLenis(lenis);
    lenis.on("scroll", ScrollTrigger.update);

    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    if (!appState.ready) lenis.stop();
    const onReady = () => {
      lenis.start();
      ScrollTrigger.refresh();
    };
    window.addEventListener(READY_EVENT, onReady);

    return () => {
      window.removeEventListener(READY_EVENT, onReady);
      gsap.ticker.remove(tick);
      lenis.destroy();
      setLenis(null);
    };
  }, []);

  return null;
}
