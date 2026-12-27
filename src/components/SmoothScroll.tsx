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

    // Fingers scroll the page by themselves. If the library listened in, every swipe would have to wait for our
    // code first, and on a busy phone the page would seem stuck. So on touch screens it only does what we ask for
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true, ...(touch && { eventsTarget: document.createElement("div") }) });
    setLenis(lenis);
    // a finger on the glass ends a scroll that a button has started
    const grab = () => {
      if (lenis.isScrolling !== "smooth" || lenis.isStopped) return;
      lenis.stop();
      lenis.start();
    };
    if (touch) window.addEventListener("touchstart", grab, { passive: true });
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
      window.removeEventListener("touchstart", grab);
      gsap.ticker.remove(tick);
      lenis.destroy();
      setLenis(null);
    };
  }, []);

  return null;
}
