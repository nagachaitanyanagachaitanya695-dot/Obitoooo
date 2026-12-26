/**
 * Remembers how far down each page you were. Back, forward and refresh return to that spot;
 * opening a page from a link starts at the top. Kept only for this browser tab.
 */
const KEY = "knc-scroll";
type Memory = Record<string, number>;

let memory: Memory = {};
let page = ""; // the page currently on screen
let paused = true; // while a page is changing, its scroll position means nothing
let target: number | null = null;
let timer = 0;

const store = () => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(memory));
  } catch {}
};
const note = () => {
  if (paused || window.location.pathname !== page) return;
  memory[page] = Math.round(window.scrollY);
  clearTimeout(timer);
  timer = window.setTimeout(store, 250);
};

export function startScrollMemory() {
  try {
    memory = JSON.parse(sessionStorage.getItem(KEY) || "{}");
  } catch {}
  page = window.location.pathname;
  const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  if (nav && nav.type !== "navigate") target = memory[page] ?? null;

  const back = () => {
    const path = window.location.pathname;
    if (path === page) return; // only the #hash changed
    paused = true;
    target = memory[path] ?? 0;
  };
  const leave = () => {
    note();
    store();
  };
  window.addEventListener("scroll", note, { passive: true });
  window.addEventListener("popstate", back);
  window.addEventListener("pagehide", leave);
  return () => {
    window.removeEventListener("scroll", note);
    window.removeEventListener("popstate", back);
    window.removeEventListener("pagehide", leave);
  };
}

/** The spot to return to on the page that just opened, or null to start fresh. */
export function takeScrollTarget() {
  const t = target;
  target = null;
  return t;
}

/** The new page is in place: start remembering it. */
export function pageSettled() {
  page = window.location.pathname;
  paused = false;
}
