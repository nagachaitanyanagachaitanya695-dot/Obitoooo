"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { ScrollTrigger } from "@/lib/gsap";
import { getLenis, scrollToTarget } from "@/lib/lenis";
import { pageSettled, startScrollMemory, takeScrollTarget } from "@/lib/scroll-memory";
import { appState, READY_EVENT } from "@/lib/state";
import { sceneState } from "./three/sceneState";

const jump = (y: number) => {
  getLenis()?.scrollTo(y, { immediate: true, force: true });
  window.scrollTo(0, y);
};

/**
 * Keeps the persistent layout (3D scene, smooth scroll, nav) in step with the current route:
 *  - inner pages get the calm ambient scene
 *  - going back (or refreshing) returns to where you were on that page
 *  - a page opened from a link starts at the top
 *  - "/#section" links land on that section once the home page is ready
 */
export default function RouteWatcher() {
  const pathname = usePathname();
  const first = useRef(true);

  useEffect(startScrollMemory, []);

  useEffect(() => {
    sceneState.sub = pathname !== "/";
    const isFirst = first.current;
    first.current = false;

    const settle = () => {
      getLenis()?.resize();
      ScrollTrigger.refresh();
      const back = takeScrollTarget();
      pageSettled();
      if (back !== null) {
        jump(back);
        return;
      }
      const hash = window.location.hash;
      if (pathname === "/" && hash.length > 1) {
        let el: Element | null = null;
        try {
          el = document.querySelector(hash);
        } catch {}
        if (el) {
          setTimeout(() => scrollToTarget(hash), 60);
          return;
        }
      }
      if (!isFirst) jump(0);
    };

    if (appState.ready) {
      const id = requestAnimationFrame(() => requestAnimationFrame(settle));
      return () => cancelAnimationFrame(id);
    }
    window.addEventListener(READY_EVENT, settle, { once: true });
    return () => window.removeEventListener(READY_EVENT, settle);
  }, [pathname]);

  return null;
}
