"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ChromaticAberration, EffectComposer, Vignette } from "@react-three/postprocessing";
import { BloomEffect, ChromaticAberrationEffect, FXAAEffect } from "postprocessing";
import * as THREE from "three";
import { appState, INTRO_EVENT, SCENE_READY_EVENT } from "@/lib/state";
import { sceneState, smoothstep } from "./sceneState";
import Eye from "./Eye";
import Particles from "./Particles";
import Vortex from "./Vortex";
import Castle from "./castle/Castle";
import FireSlash from "./FireSlash";
import { BG_EVENT, currentBg } from "@/lib/bg-preview";
import WorkGallery from "./WorkGallery";
import Katana from "./Katana";
import Shards from "./Shards";

const damp = THREE.MathUtils.damp;

/** Samples page scroll once per frame, before anything else updates. */
function ScrollSampler() {
  const frames = useRef(0);
  // Page positions, re-measured now and then: reading layout every frame makes scrolling stutter
  const page = useRef({ age: Infinity, max: 1, contact: Infinity, workTop: Infinity, workHeight: 0 });
  useEffect(() => {
    const on = () => (sceneState.pulse = 1);
    window.addEventListener("pointerdown", on);
    return () => window.removeEventListener("pointerdown", on);
  }, []);
  useFrame((_, dt) => {
    const s = sceneState;
    s.pulse *= Math.exp(-2.6 * Math.min(dt, 0.05));
    const y = window.scrollY;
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
        intensity: currentBg() ? 1.15 : 1.9,
        luminanceThreshold: currentBg() ? 0.55 : 0.38,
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
      {mobile && currentBg() ? <primitive object={smooth} /> : <></>}
      <primitive object={bloom} />
      {/* an extra full-screen pass, too subtle to be worth it on a phone */}
      {mobile ? (
        <></>
      ) : (
        <ChromaticAberration ref={ca} offset={offset.current} radialModulation={false} modulationOffset={0} />
      )}
      <Vignette darkness={currentBg() ? 0.72 : 1} offset={currentBg() ? 0.2 : 0.16} />
    </EffectComposer>
  );
}

/** Finds how sharp this device can draw the scene without stuttering. */
function AdaptiveResolution() {
  const setDpr = useThree((s) => s.setDpr);
  const gl = useThree((s) => s.gl);
  const acc = useRef({ time: 0, frames: 0, slow: 0, from: 0, done: false });
  useFrame((_, dt) => {
    const a = acc.current;
    if (a.done || !appState.ready || dt > 0.25) return;
    a.time += dt;
    if (++a.frames < 30) return;
    const avg = a.time / a.frames;
    a.time = a.frames = 0;
    if (avg < 1 / 45) return;
    const dpr = gl.getPixelRatio();
    const least = currentBg() ? 0.75 : 1;
    a.from ||= dpr;
    a.slow ||= avg;
    // One big step when far behind, since every change costs a hitch of its own
    if (dpr > least) return setDpr(Math.max(least, dpr - (avg > 1 / 32 ? 0.5 : 0.25)));
    a.done = true;
    if (avg < a.slow * 0.93) sceneState.lite = avg > 1 / 40;
    else {
      // Fewer pixels changed nothing. Battery savers hold phones at 30 frames, and then sharp is better
      setDpr(a.from);
      sceneState.lite = avg > 1 / 28;
    }
  });
  return null;
}

/** Phones start a little less sharp, unless they are strong ones. */
function sharpest() {
  if (window.innerWidth >= 768) return 1.5;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return !/Android/.test(navigator.userAgent) || (memory ?? 4) >= 8 ? 1.5 : 1.25;
}

export default function Scene() {
  const [paused, setPaused] = useState(appState.intro === "playing");
  useEffect(() => {
    const on = () => setPaused(appState.intro === "playing");
    on();
    window.addEventListener(INTRO_EVENT, on);
    return () => window.removeEventListener(INTRO_EVENT, on);
  }, []);
  const [bg, setBg] = useState(currentBg);
  useEffect(() => {
    const on = () => setBg(currentBg());
    window.addEventListener(BG_EVENT, on);
    return () => window.removeEventListener(BG_EVENT, on);
  }, []);
  return (
    <Canvas
      frameloop={paused ? "never" : "always"}
      dpr={[1, bg === 1 ? sharpest() : 1.5]}
      gl={{ antialias: false, powerPreference: "high-performance", alpha: false, stencil: false }}
      camera={{ position: [0, 0, 6], fov: 40, near: 0.1, far: 100 }}
      eventSource={document.body}
      eventPrefix="client"
      onCreated={({ gl }) => gl.setClearColor("#000000")}
    >
      <ScrollSampler />
      <AdaptiveResolution />
      <Rig />
      {bg === 0 ? (
        <>
          <Vortex />
          <Particles />
          <Shards />
        </>
      ) : (
        <>
          <Castle />
          <FireSlash />
        </>
      )}
      <Katana key={bg} blue={bg !== 0} />
      <Eye />
      <WorkGallery />
      <Effects />
    </Canvas>
  );
}
