"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, ChromaticAberration, EffectComposer, Vignette } from "@react-three/postprocessing";
import { ChromaticAberrationEffect } from "postprocessing";
import * as THREE from "three";
import { appState, INTRO_EVENT, SCENE_READY_EVENT } from "@/lib/state";
import { sceneState, smoothstep } from "./sceneState";
import Eye from "./Eye";
import Particles from "./Particles";
import Vortex from "./Vortex";
import WorkGallery from "./WorkGallery";
import Katana from "./Katana";
import Shards from "./Shards";

const damp = THREE.MathUtils.damp;

/** Samples page scroll once per frame, before anything else updates. */
function ScrollSampler() {
  const frames = useRef(0);
  const els = useRef<{ contact: HTMLElement | null; work: HTMLElement | null }>({ contact: null, work: null });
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
    const max = Math.max(1, document.documentElement.scrollHeight - vh);
    const raw = (y - s.y) / Math.max(dt, 1 / 240);
    s.vel = damp(s.vel, raw, 6, dt);
    s.y = y;
    s.h = y / vh;
    s.end = y / max;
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
    const e = els.current;
    if (!e.contact?.isConnected) e.contact = document.getElementById("contact");
    if (!e.work?.isConnected) e.work = document.getElementById("work");
    const c = e.contact ? (vh - e.contact.getBoundingClientRect().top) / vh : 0;
    s.outro = smoothstep(0.45, 0.95, c);
    // Work flythrough progress (the section is tall; its content is sticky)
    if (e.work) {
      const r = e.work.getBoundingClientRect();
      s.workRaw = -r.top / Math.max(1, r.height - vh);
      s.work = Math.min(1, Math.max(0, s.workRaw));
      const enter = (vh - r.top) / vh; // 0 → top at bottom edge, 1 → top at top edge
      const leave = r.bottom / vh; // 1 → bottom at bottom edge, 0 → bottom at top edge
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

function Effects() {
  const mobile = useThree((s) => s.size.width < 768);
  const ca = useRef<ChromaticAberrationEffect>(null);
  const offset = useRef(new THREE.Vector2(0.0006, 0.0006));
  useFrame(() => {
    const s = sceneState;
    const v = 0.0006 + Math.min(Math.abs(s.vel) / 1e6, 0.004) + s.suck * 0.004;
    offset.current.set(v, v * 0.6);
    if (ca.current) ca.current.offset = offset.current;
  });
  return (
    <EffectComposer multisampling={mobile ? 0 : 4}>
      <Bloom mipmapBlur intensity={1.9} luminanceThreshold={0.38} luminanceSmoothing={0.25} radius={0.82} />
      <ChromaticAberration
        ref={ca}
        offset={offset.current}
        radialModulation={false}
        modulationOffset={0}
      />
      <Vignette darkness={1} offset={0.16} />
    </EffectComposer>
  );
}

/** Steps the render resolution down on devices that can't hold a smooth frame rate. */
function AdaptiveResolution() {
  const setDpr = useThree((s) => s.setDpr);
  const gl = useThree((s) => s.gl);
  const acc = useRef({ time: 0, frames: 0 });
  useFrame((_, dt) => {
    const a = acc.current;
    if (!appState.ready || dt > 0.25) return;
    a.time += dt;
    if (++a.frames < 50) return;
    const avg = a.time / a.frames;
    a.time = a.frames = 0;
    const dpr = gl.getPixelRatio();
    if (avg > 1 / 45 && dpr > 1) setDpr(Math.max(1, dpr - 0.25));
  });
  return null;
}

export default function Scene() {
  const [paused, setPaused] = useState(appState.intro === "playing");
  useEffect(() => {
    const on = () => setPaused(appState.intro === "playing");
    on();
    window.addEventListener(INTRO_EVENT, on);
    return () => window.removeEventListener(INTRO_EVENT, on);
  }, []);
  return (
    <Canvas
      frameloop={paused ? "never" : "always"}
      dpr={[1, 1.5]}
      gl={{ antialias: false, powerPreference: "high-performance", alpha: false, stencil: false }}
      camera={{ position: [0, 0, 6], fov: 40, near: 0.1, far: 100 }}
      eventSource={document.body}
      eventPrefix="client"
      onCreated={({ gl }) => gl.setClearColor("#000000")}
    >
      <ScrollSampler />
      <AdaptiveResolution />
      <Rig />
      <Vortex />
      <Particles />
      <Shards />
      <Katana />
      <Eye />
      <WorkGallery />
      <Effects />
    </Canvas>
  );
}
