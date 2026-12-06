/**
 * Shared app-level flags (DOM <-> WebGL). Mutable on purpose: read inside animation loops.
 * Stored on globalThis so the lazily-loaded WebGL chunk and the page always share one instance.
 */
type AppState = { ready: boolean; sceneReady: boolean };

const g = globalThis as typeof globalThis & { __obitoApp?: AppState };

export const appState: AppState = (g.__obitoApp ??= { ready: false, sceneReady: false });

export const READY_EVENT = "obito:ready";
export const SCENE_READY_EVENT = "obito:scene-ready";
