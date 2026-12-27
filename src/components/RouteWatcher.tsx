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

const find = (hash: string) => {
  try {
    return document.querySelector(hash);
  } catch {
    return null;
  }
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
    let timer = 0;

    /** The home page loads its sections in parts: set off once the wanted one is there and the page has stopped growing. */
    const travel = (hash: string) => {
      let height = 0;
      let calm = 0;
      let looks = 0;
      const look = () => {
        if (window.scrollY > 60 || window.location.hash !== hash) return; // the visitor is already going somewhere
        const h = document.documentElement.scrollHeight;
        calm = h === height && find(hash) ? calm + 1 : 0;
        height = h;
        if (calm >= 3 || (++looks > 50 && find(hash))) {
          getLenis()?.resize();
          scrollToTarget(hash);
        } else if (looks <= 50) timer = window.setTimeout(look, 90);
      };
      look();
    };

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
      if (!isFirst) jump(0);
      if (pathname === "/" && hash.length > 1) travel(hash);
    };

    if (appState.ready) {
      const id = requestAnimationFrame(() => requestAnimationFrame(settle));
      return () => {
        cancelAnimationFrame(id);
        clearTimeout(timer);
      };
    }
    window.addEventListener(READY_EVENT, settle, { once: true });
    return () => {
      window.removeEventListener(READY_EVENT, settle);
      clearTimeout(timer);
    };
  }, [pathname]);

  return null;
}
