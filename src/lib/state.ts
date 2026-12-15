/**
 * Shared app-level flags (DOM <-> WebGL). Mutable on purpose: read inside animation loops.
 * Stored on globalThis so the lazily-loaded WebGL chunk and the page always share one instance.
 */
type AppState = { ready: boolean; sceneReady: boolean; introHold: boolean };

const g = globalThis as typeof globalThis & { __kncApp?: AppState };

export const appState: AppState = (g.__kncApp ??= { ready: false, sceneReady: false, introHold: false });

export const READY_EVENT = "knc:ready";
export const SCENE_READY_EVENT = "knc:scene-ready";

/** sessionStorage key: the intro plays once per visit. */
export const INTRO_KEY = "knc-intro-played";

/**
 * While the intro plays, the main 3D scene is paused so the intro has the GPU to itself
 * and never stutters. The scene is compiled first (while the screen is still black),
 * paused for the swirl, and running again before the site shows through.
 */
export const INTRO_HOLD_EVENT = "knc:intro-hold";

export function setIntroHold(on: boolean) {
  if (appState.introHold === on) return;
  appState.introHold = on;
  window.dispatchEvent(new Event(INTRO_HOLD_EVENT));
}
