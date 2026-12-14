/**
 * Shared app-level flags (DOM <-> WebGL). Mutable on purpose: read inside animation loops.
 * Stored on globalThis so the lazily-loaded WebGL chunk and the page always share one instance.
 */
type AppState = { ready: boolean; sceneReady: boolean; introHandoff: boolean };

const g = globalThis as typeof globalThis & { __kncApp?: AppState };

export const appState: AppState = (g.__kncApp ??= { ready: false, sceneReady: false, introHandoff: false });

export const READY_EVENT = "knc:ready";
export const SCENE_READY_EVENT = "knc:scene-ready";

/** Fired once the intro no longer needs the GPU to itself, so the main 3D scene can start. */
export const INTRO_HANDOFF_EVENT = "knc:intro-handoff";
/** sessionStorage key: the intro plays once per visit. */
export const INTRO_KEY = "knc-intro-played";

export function introHandoff() {
  if (appState.introHandoff) return;
  appState.introHandoff = true;
  window.dispatchEvent(new Event(INTRO_HANDOFF_EVENT));
}
