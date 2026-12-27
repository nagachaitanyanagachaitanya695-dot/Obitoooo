"use client";

import dynamic from "next/dynamic";
import { Component, type ReactNode } from "react";
import { appState, SCENE_READY_EVENT } from "@/lib/state";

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

export default function Experience() {
  return (
    // as tall as the screen without its address bar: when that slides away while somebody scrolls, nothing has to be built again
    <div className="pointer-events-none fixed inset-0 z-0 h-lvh" aria-hidden>
      <GLBoundary>
        <Scene />
      </GLBoundary>
    </div>
  );
}
