import { appState, READY_EVENT } from "./state";

/** Runs `fn` when the browser has nothing better to do, and never before the intro has finished. */
export function whenIdle(fn: () => void) {
  let cancel = () => {};
  const queue = () => {
    if ("requestIdleCallback" in window) {
      const id = requestIdleCallback(fn, { timeout: 2000 });
      cancel = () => cancelIdleCallback(id);
    } else {
      const id = setTimeout(fn, 300);
      cancel = () => clearTimeout(id);
    }
  };
  if (appState.ready) queue();
  else {
    window.addEventListener(READY_EVENT, queue, { once: true });
    cancel = () => window.removeEventListener(READY_EVENT, queue);
  }
  return () => cancel();
}
