"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { ScrollTrigger } from "@/lib/gsap";
import { getLenis, scrollToTarget } from "@/lib/lenis";
import { appState, READY_EVENT } from "@/lib/state";
import { sceneState } from "./three/sceneState";

/**
 * Keeps the persistent layout (3D scene, smooth scroll, nav) in step with the current route:
 *  - inner pages get the calm ambient scene
 *  - a new page starts at the top
 *  - "/#section" links land on that section once the home page is ready
 */
export default function RouteWatcher() {
  const pathname = usePathname();
  const first = useRef(true);

  useEffect(() => {
    sceneState.sub = pathname !== "/";
    const isFirst = first.current;
    first.current = false;

    const settle = () => {
      const lenis = getLenis();
      lenis?.resize();
      ScrollTrigger.refresh();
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
      if (!isFirst) {
        lenis?.scrollTo(0, { immediate: true, force: true });
        window.scrollTo(0, 0);
      }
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
