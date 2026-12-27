"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ChromaticAberration, EffectComposer, Vignette } from "@react-three/postprocessing";
import { BloomEffect, ChromaticAberrationEffect, FXAAEffect } from "postprocessing";
import * as THREE from "three";
import { appState, INTRO_EVENT, SCENE_READY_EVENT } from "@/lib/state";
import { sceneState, smoothstep } from "./sceneState";
import Eye from "./Eye";
import Castle from "./castle/Castle";
import FireSlash from "./FireSlash";
import WorkGallery from "./WorkGallery";
import Katana from "./Katana";
import { Quality, sharpness } from "./quality";

const damp = THREE.MathUtils.damp;

/** Samples page scroll once per frame, before anything else updates. */
function ScrollSampler() {
  const frames = useRef(0);
  // Page positions, re-measured now and then: reading layout every frame makes scrolling stutter
  const page = useRef({ age: Infinity, max: 1, contact: Infinity, workTop: Infinity, workHeight: 0 });
  // Asking the page where it is in the middle of a frame makes the browser lay it out twice
  const at = useRef(0);
  useEffect(() => {
    const on = () => (sceneState.pulse = 1);
    const scroll = () => (at.current = window.scrollY);
    scroll();
    window.addEventListener("pointerdown", on);
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", on);
      window.removeEventListener("scroll", scroll);
    };
  }, []);
  useFrame((_, dt) => {
    const s = sceneState;
    s.pulse *= Math.exp(-2.6 * Math.min(dt, 0.05));
    const y = at.current;
    const vh = window.innerHeight;
    const m = page.current;
    if (++m.age > 30) {
      m.age = 0;
      m.max = Math.max(1, document.documentElement.scrollHeight - vh);
      const contact = document.getElementById("contact")?.getBoundingClientRect();
      const work = document.getElementById("work")?.getBoundingClientRect();
      m.contact = contact ? contact.top + y : Infinity;
      m.workTop = work ? work.top + y : Infinity;
      m.workHeight = work?.height ?? 0;
    }
    const raw = (y - s.y) / Math.max(dt, 1 / 240);
    s.vel = damp(s.vel, raw, 6, dt);
    s.y = y;
    s.h = y / vh;
    s.end = y / m.max;
    if (s.sub) {
      // Inner pages: hero props stay away (katana gone, eye to the side), gentle parallax only
      s.h = 1.6 + (y / vh) * 0.25;
      s.suck = 0;
      s.outro = 0;
      s.work = 0;
      s.workRaw = -1;
      s.workVis = 0;
      if (!appState.sceneReady && ++frames.current > 4) {
        appState.sceneReady = true;
        window.dispatchEvent(new Event(SCENE_READY_EVENT));
      }
      return;
    }
    s.suck = smoothstep(0.25, 0.85, s.h) * (1 - smoothstep(0.9, 1.35, s.h));
    // The eye returns centre-stage as the Contact section scrolls into view
    const c = (vh - (m.contact - y)) / vh;
    s.outro = smoothstep(0.45, 0.95, c);
    // Work flythrough progress (the section is tall; its content is sticky)
    if (m.workHeight) {
      const top = m.workTop - y;
      s.workRaw = -top / Math.max(1, m.workHeight - vh);
      s.work = Math.min(1, Math.max(0, s.workRaw));
      const enter = (vh - top) / vh; // 0 → top at bottom edge, 1 → top at top edge
      const leave = (top + m.workHeight) / vh; // 1 → bottom at bottom edge, 0 → bottom at top edge
      s.workVis = smoothstep(0.15, 0.85, enter) * smoothstep(0.1, 0.75, leave);
    }

    if (!appState.sceneReady && ++frames.current > 4) {
      appState.sceneReady = true;
      window.dispatchEvent(new Event(SCENE_READY_EVENT));
    }
  }, -1);
  return null;
}

function Rig() {
  useFrame((state, dt) => {
    const s = sceneState;
    const cam = state.camera as THREE.PerspectiveCamera;
    cam.position.x = damp(cam.position.x, state.pointer.x * 0.35, 2.5, dt);
    cam.position.y = damp(cam.position.y, state.pointer.y * 0.25, 2.5, dt);
    cam.position.z = damp(cam.position.z, 6 - s.suck * 1.3, 3, dt);
    cam.lookAt(0, 0, 0);
    cam.rotation.z += s.suck * 0.25;
    const fov = 40 + s.suck * 12 + Math.min(Math.abs(s.vel) / 500, 5);
    cam.fov = damp(cam.fov, fov, 4, dt);
    cam.updateProjectionMatrix();
  });
  return null;
}

/** The usual bloom, computed at half resolution: the glow looks the same, at a fraction of the GPU work. */
class HalfResBloom extends BloomEffect {
  setSize(width: number, height: number) {
    super.setSize(Math.ceil(width / 2), Math.ceil(height / 2));
  }
}

function Effects() {
  const mobile = useThree((s) => s.size.width < 768);
  const ca = useRef<ChromaticAberrationEffect>(null);
  const bloom = useMemo(
    () =>
      new HalfResBloom({
        mipmapBlur: true,
        intensity: 1.15,
        luminanceThreshold: 0.55,
        luminanceSmoothing: 0.25,
        radius: 0.82,
        levels: 7,
      }),
    [],
  );
  const smooth = useMemo(() => {
    const e = new FXAAEffect();
    e.minEdgeThreshold = 0.003;
    e.maxEdgeThreshold = 0.1;
    e.samples = 6;
    return e;
  }, []);
  useEffect(
    () => () => {
      bloom.dispose();
      smooth.dispose();
    },
    [bloom, smooth],
  );
  const offset = useRef(new THREE.Vector2(0.0006, 0.0006));
  useFrame(() => {
    const s = sceneState;
    const v = 0.0006 + Math.min(Math.abs(s.vel) / 1e6, 0.004) + s.suck * 0.004;
    offset.current.set(v, v * 0.6);
    if (ca.current) ca.current.offset = offset.current;
  });
  return (
    <EffectComposer multisampling={mobile ? 0 : 4}>
      {/* phones get their edges smoothed here, which costs far less than drawing them finer */}
      {mobile ? <primitive object={smooth} /> : <></>}
      <primitive object={bloom} />
      {/* an extra full-screen pass, too subtle to be worth it on a phone */}
      {mobile ? (
        <></>
      ) : (
        <ChromaticAberration ref={ca} offset={offset.current} radialModulation={false} modulationOffset={0} />
      )}
      <Vignette darkness={0.72} offset={0.2} />
    </EffectComposer>
  );
}

/** Keeps an eye on the frames and draws sharper or simpler as the device allows. */
function Governor({ quality }: { quality: Quality }) {
  const setDpr = useThree((s) => s.setDpr);
  useFrame((_, dt) => {
    if (!appState.ready || !quality.frame(dt)) return;
    setDpr(quality.sharpness);
    sceneState.lite = quality.lite;
  });
  return null;
}

/**
 * Draws the frames. Screens that refresh 120 times a second get 60: twice the work would only make
 * the phone hot, and a hot phone stutters. Nothing is drawn while a menu or the cart covers the page.
 */
function Pace({ paused }: { paused: boolean }) {
  const advance = useThree((s) => s.advance);
  useEffect(() => {
    if (paused) return;
    let id = 0;
    let n = 0;
    let last = 0;
    let shown = 0;
    let gap = 16.7; // between two refreshes of the screen
    const tick = (now: number) => {
      id = requestAnimationFrame(tick);
      const d = now - last;
      last = now;
      if (d > 3 && d < gap * 1.5) gap += (d - gap) * 0.06;
      const every = Math.max(1, Math.floor(1000 / gap / 58));
      if (++n % every) return;
      if (sceneState.covered && now - shown < 400) return;
      shown = now;
      advance(now / 1000);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [advance, paused]);
  return null;
}

export default function Scene() {
  const [paused, setPaused] = useState(appState.intro === "playing");
  const [quality] = useState(() => new Quality(...sharpness()));
  useEffect(() => {
    const on = () => setPaused(appState.intro === "playing");
    on();
    window.addEventListener(INTRO_EVENT, on);
    return () => window.removeEventListener(INTRO_EVENT, on);
  }, []);
  return (
    <Canvas
      frameloop="never"
      dpr={quality.sharpness}
      gl={{ antialias: false, powerPreference: "high-performance", alpha: false, stencil: false }}
      camera={{ position: [0, 0, 6], fov: 40, near: 0.1, far: 100 }}
      eventSource={document.body}
      eventPrefix="client"
      onCreated={({ gl }) => gl.setClearColor("#000000")}
    >
      <ScrollSampler />
      <Pace paused={paused} />
      <Governor quality={quality} />
      <Rig />
      <Castle />
      <FireSlash />
      <Katana />
      <Eye />
      <WorkGallery />
      <Effects />
    </Canvas>
  );
}
