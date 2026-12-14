/**
 * Shared app-level flags (DOM <-> WebGL). Mutable on purpose: read inside animation loops.
 * Stored on globalThis so the lazily-loaded WebGL chunk and the page always share one instance.
 */
type AppState = { ready: boolean; sceneReady: boolean };

const g = globalThis as typeof globalThis & { __kncApp?: AppState };

export const appState: AppState = (g.__kncApp ??= { ready: false, sceneReady: false });

export const READY_EVENT = "knc:ready";
export const SCENE_READY_EVENT = "knc:scene-ready";
