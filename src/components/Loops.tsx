"use client";

import { useEffect } from "react";

const target = (a: Animation) => (a.effect as KeyframeEffect | null)?.target ?? null;
const endless = (a: Animation) => a.effect?.getComputedTiming().iterations === Infinity;

/**
 * Endless animations run only while somebody can see them. Browsers keep the unseen ones going as well,
 * and on a phone the time that takes is missing from the 3D scene. What waits out of sight for its turn looks after
 * itself: [data-own-loop].
 */
export default function Loops() {
  useEffect(() => {
    if (!document.getAnimations || !("IntersectionObserver" in window)) return;
    const known = new WeakSet<Element>();
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          for (const a of e.target.getAnimations({ subtree: true })) {
            if (target(a) !== e.target || !endless(a)) continue;
            if (e.isIntersecting) a.play();
            else a.pause();
          }
      },
      { rootMargin: "60px" },
    );
    const scan = () => {
      for (const a of document.getAnimations()) {
        const el = target(a);
        if (!el || known.has(el) || !endless(a) || el.hasAttribute("data-own-loop")) continue;
        known.add(el);
        // sheets that open and close look after their own (globals.css)
        if (!el.closest('[role="dialog"], aside')) seen.observe(el);
      }
    };
    // a new page, or a part of one that arrives late
    let timer = 0;
    const news = new MutationObserver((list) => {
      if (timer || !list.some((m) => Array.prototype.some.call(m.addedNodes, (n: Node) => n.nodeType === Node.ELEMENT_NODE))) return;
      timer = window.setTimeout(() => {
        timer = 0;
        scan();
      }, 250);
    });
    news.observe(document.body, { childList: true, subtree: true });
    scan();
    return () => {
      clearTimeout(timer);
      news.disconnect();
      seen.disconnect();
    };
  }, []);
  return null;
}
