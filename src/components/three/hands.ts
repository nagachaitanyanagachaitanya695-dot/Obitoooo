import { useEffect, useRef } from "react";

/** Page controls keep their own taps and drags. */
export const CONTROLS =
  "a,button,input,textarea,select,label,summary,form,video,iframe,dialog,[role=button],[role=dialog],[data-own-drag]";

export type Hands = {
  /** Pixels dragged since the 3D scene last looked. */
  dx: number;
  dy: number;
  down: boolean;
  /** Seconds the pointer still counts as active after its last move. */
  active: number;
  /** True while the pointer rests on words or a button: things should keep clear of it then. */
  words: boolean;
  tap: { x: number; y: number } | null;
};

const hasText = (el: Element | null) =>
  !!el && [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());

/**
 * On touch screens a clearly sideways drag over `el` belongs to the 3D; the browser would take it for a useless
 * sideways scroll. Anything steeper is left alone, so a slanted thumb always scrolls the page.
 */
export function sideways(el: HTMLElement) {
  let from: { x: number; y: number } | null = null;
  let mine: boolean | null = null;
  const start = (e: TouchEvent) => {
    const free = e.touches.length === 1 && !(e.target instanceof Element && e.target.closest(CONTROLS));
    from = free ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
    mine = null;
  };
  const move = (e: TouchEvent) => {
    if (!from) return;
    const dx = Math.abs(e.touches[0].clientX - from.x);
    const dy = Math.abs(e.touches[0].clientY - from.y);
    if (mine === null && dx + dy > 5) mine = dx > dy * 2.4;
    if (mine && e.cancelable) e.preventDefault();
  };
  el.addEventListener("touchstart", start, { passive: true });
  el.addEventListener("touchmove", move, { passive: false });
  return () => {
    el.removeEventListener("touchstart", start);
    el.removeEventListener("touchmove", move);
  };
}

/** Drags and taps on the empty parts of the page. Up and down still scrolls on touch screens. */
export function useHands() {
  const ref = useRef<Hands>({ dx: 0, dy: 0, down: false, active: 0, words: false, tap: null });
  useEffect(() => {
    const h = ref.current;
    let x = 0;
    let y = 0;
    let from = { x: 0, y: 0, at: 0 };
    let moved = false;
    let grab = false;
    let mouse = false;
    let under: EventTarget | null = null;
    const down = (e: PointerEvent) => {
      const el = e.target instanceof Element ? e.target : null;
      if (e.button !== 0 || !e.isPrimary || el?.closest(CONTROLS)) return;
      h.down = true;
      moved = false;
      mouse = e.pointerType === "mouse";
      grab = !mouse || !hasText(el); // words can still be selected with a mouse
      from = { x: (x = e.clientX), y: (y = e.clientY), at: e.timeStamp };
    };
    const move = (e: PointerEvent) => {
      h.active = 1.2;
      if (e.target !== under) {
        under = e.target;
        h.words = under instanceof Element && (!!under.closest(CONTROLS) || hasText(under));
      }
      if (!h.down) return;
      if (!moved && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 7) return;
      moved = true;
      if (grab) {
        h.dx += e.clientX - x;
        h.dy += e.clientY - y;
      }
      x = e.clientX;
      y = e.clientY;
    };
    const up = (e: PointerEvent) => {
      if (h.down && !moved && e.type === "pointerup" && e.timeStamp - from.at < 450) {
        h.tap = { x: e.clientX, y: e.clientY };
        h.active = 1.2;
      }
      h.down = false;
    };
    const select = (e: Event) => {
      // turning the castle must not mark the page's words; a long press on them still does
      if (h.down && grab && (mouse || moved)) e.preventDefault();
    };
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    window.addEventListener("pointercancel", up, { passive: true });
    document.addEventListener("selectstart", select);
    return () => {
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      document.removeEventListener("selectstart", select);
    };
  }, []);
  return ref;
}
