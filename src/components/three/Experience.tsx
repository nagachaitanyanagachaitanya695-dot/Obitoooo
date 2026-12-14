"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { appState, INTRO_HANDOFF_EVENT, introHandoff, SCENE_READY_EVENT } from "@/lib/state";

const Scene = dynamic(() => import("./Scene"), { ssr: false });

/** If WebGL is unavailable, fail quietly and let the page (and preloader) carry on. */
class GLBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    appState.sceneReady = true;
    window.dispatchEvent(new Event(SCENE_READY_EVENT));
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const subscribe = (cb: () => void) => {
  window.addEventListener(INTRO_HANDOFF_EVENT, cb);
  return () => window.removeEventListener(INTRO_HANDOFF_EVENT, cb);
};

/**
 * The main scene waits until the intro is winding down, so phones never run two
 * full WebGL scenes at once. A safety timer starts it anyway if the intro never loads.
 */
export default function Experience() {
  const ready = useSyncExternalStore(subscribe, () => appState.introHandoff, () => false);

  useEffect(() => {
    if (appState.introHandoff) return;
    const t = setTimeout(introHandoff, 10_000);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0" aria-hidden>
      {ready && (
        <GLBoundary>
          <Scene />
        </GLBoundary>
      )}
    </div>
  );
}
