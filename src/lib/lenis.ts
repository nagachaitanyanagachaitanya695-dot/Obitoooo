import type Lenis from "lenis";

let instance: Lenis | null = null;

export const setLenis = (l: Lenis | null) => {
  instance = l;
};

export const getLenis = () => instance;

export function scrollToTarget(target: string | number | HTMLElement) {
  // Sections inside a [data-fx] block are transformed (shifted/tilted) until they scroll in,
  // which would throw off the measured position. Measure the untransformed wrapper instead.
  if (typeof target === "string") {
    let el: Element | null = null;
    try {
      el = document.querySelector(target);
    } catch {}
    const anchor = (el?.closest("[data-fx]") as HTMLElement | null) ?? (el as HTMLElement | null);
    if (anchor) target = anchor;
  }
  if (instance) {
    instance.scrollTo(target, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
    return;
  }
  if (typeof target === "number") window.scrollTo({ top: target, behavior: "smooth" });
  else if (typeof target === "string") document.querySelector(target)?.scrollIntoView({ behavior: "smooth" });
  else target.scrollIntoView({ behavior: "smooth" });
}
