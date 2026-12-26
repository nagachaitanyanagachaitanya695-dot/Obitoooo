import { whenIdle } from "./idle";

const taps = new Map<string, () => void>();

/** Called by a section once it works: repeats a tap that came a moment too early. */
export function awake(id: string) {
  taps.get(id)?.();
  taps.delete(id);
}

let line: Promise<void> = Promise.resolve();

/**
 * Lets a section that is already visible as server-rendered HTML wake up later: when it is about
 * one and a half screens away, or one by one while the browser is idle, whichever comes first.
 * Keeps the start of the page free of work nobody can see yet.
 */
export function whenNeeded(id: string): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  const el = document.getElementById(id);
  if (!el) return Promise.resolve(); // arrived from another page: there is no HTML yet, so load now
  return new Promise((resolve) => {
    const go = () => {
      io.disconnect();
      resolve();
    };
    const io = new IntersectionObserver(([e]) => e.isIntersecting && go(), { rootMargin: "150% 0px" });
    io.observe(el);
    let tapped: HTMLElement | null = null;
    const tap = (e: Event) => {
      tapped = (e.target as Element).closest("button");
      go();
    };
    el.addEventListener("click", tap);
    taps.set(id, () => {
      el.removeEventListener("click", tap);
      if (tapped?.isConnected) tapped.click();
    });
    line = line.then(
      () =>
        new Promise<void>((next) => {
          whenIdle(() => {
            go();
            setTimeout(next, 60);
          });
        }),
    );
  });
}
