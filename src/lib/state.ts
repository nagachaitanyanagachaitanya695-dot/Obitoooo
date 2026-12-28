/**
 * Shared app-level flags (DOM <-> WebGL). Mutable on purpose: read inside animation loops.
 * Stored on globalThis so the lazily-loaded WebGL chunk and the page always share one instance.
 */
type IntroPhase = "pending" | "playing" | "done";
type AppState = { ready: boolean; sceneReady: boolean; intro: IntroPhase; entered?: boolean };

const g = globalThis as typeof globalThis & { __kncApp?: AppState };

export const appState: AppState = (g.__kncApp ??= { ready: false, sceneReady: false, intro: "pending" });

export const READY_EVENT = "knc:ready";
export const SCENE_READY_EVENT = "knc:scene-ready";
export const INTRO_EVENT = "knc:intro";

/** The visitor has tapped the door. Browsers allow sound from then on, so the film waits for it. */
export const ENTER_EVENT = "knc:enter";
export function enter() {
  if (appState.entered) return;
  appState.entered = true;
  window.dispatchEvent(new Event(ENTER_EVENT));
}
/** Nobody is locked out: after this time the door opens by itself, without sound. */
export const DOOR_MS = 12000;

export function setIntro(phase: IntroPhase) {
  if (appState.intro === phase) return;
  appState.intro = phase;
  window.dispatchEvent(new Event(INTRO_EVENT));
}

const INTRO_KEY = "knc-intro-played";

export const markIntroPlayed = () => sessionStorage.setItem(INTRO_KEY, "1");

export const shouldPlayIntro = () =>
  appState.intro !== "done" &&
  window.location.pathname === "/" &&
  !sessionStorage.getItem(INTRO_KEY) &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
