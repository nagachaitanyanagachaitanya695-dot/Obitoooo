"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useNewYear } from "@/lib/season";
import { appState, INTRO_EVENT, SCENE_READY_EVENT } from "@/lib/state";
import { sceneState, smoothstep } from "./sceneState";
import Eye from "./Eye";
import Castle from "./castle/Castle";
import FireSlash from "./FireSlash";
import WorkGallery from "./WorkGallery";
import Katana from "./Katana";
import Particles from "./Particles";
import Snowfall from "./Snowfall";
import { Finish } from "./finish";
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

/** Draws the scene and gives it its last coat: full sharpness, glow, a darker rim. */
function Coat({ quality, whole }: { quality: Quality; whole: boolean }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const coat = useMemo(() => new Finish(gl), [gl]);
  useEffect(() => () => coat.dispose(), [coat]);
  useEffect(() => {
    if (!whole) return;
    let on = true;
    const go = () => {
      if (on) sceneState.warm = true;
    };
    coat.warm(scene, camera).then(go, go);
    const late = setTimeout(go, 5000);
    return () => {
      on = sceneState.warm = false;
      clearTimeout(late);
    };
  }, [coat, scene, camera, whole]);
  useFrame(({ scene, camera, size }) => {
    const s = sceneState;
    const { px, smooth } = quality;
    coat.setSize(Math.round(size.width * px), Math.round(size.height * px), smooth);
    // too subtle to be worth it on a phone
    coat.render(scene, camera, quality.sharp, size.width < 768 ? 0 : Math.min(Math.abs(s.vel) / 1e6, 0.004) + s.suck * 0.004);
  }, 1);
  return null;
}

/** Draws the pictures, evenly spaced, and tells the quality keeper what each of them cost. Hardly anything is drawn while a menu or the cart covers the page. */
function Pace({ paused, quality }: { paused: boolean; quality: Quality }) {
  const advance = useThree((s) => s.advance);
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    if (paused) return;
    let id = 0;
    let n = 0;
    let last = 0;
    let shown = 0;
    const gaps: number[] = [];
    const tune = () => {
      const s = sceneState;
      s.px = quality.px;
      s.lite = quality.lite;
      // finer textures than the pixels ask for: they are rebuilt at the screen's own sharpness
      s.bias = -0.55 * Math.max(0, Math.log2(gl.getPixelRatio() / quality.px));
    };
    tune();
    const tick = (now: number) => {
      id = requestAnimationFrame(tick);
      const d = now - last;
      last = now;
      if (d > 3 && d < 60 && gaps.push(d) > 30) {
        // late pictures make gaps longer, never shorter
        gaps.sort((a, b) => a - b);
        quality.refresh(gaps[4]);
        gaps.length = 0;
      }
      if (!sceneState.warm) return;
      if (sceneState.covered) {
        if (now - shown < 400) return;
        shown = now;
        return advance(now / 1000);
      }
      if (++n % quality.every) return;
      const dt = (now - shown) / 1000;
      shown = now;
      const t = performance.now();
      advance(now / 1000);
      if (appState.ready && quality.frame(dt, performance.now() - t)) tune();
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [advance, gl, paused, quality]);
  return null;
}

export default function Scene() {
  const [paused, setPaused] = useState(appState.intro === "playing");
  const snow = useNewYear();
  const [{ quality, screen }] = useState(() => {
    const { start, most, screen } = sharpness();
    return { quality: new Quality(start, most), screen };
  });
  useEffect(() => {
    const on = () => setPaused(appState.intro === "playing");
    on();
    window.addEventListener(INTRO_EVENT, on);
    return () => window.removeEventListener(INTRO_EVENT, on);
  }, []);
  // Put together in three steps, so the page can answer a finger in between
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (step > 1) return;
    const id = setTimeout(() => setStep(step + 1), 30);
    return () => clearTimeout(id);
  }, [step]);
  return (
    <Canvas
      frameloop="never"
      flat
      dpr={screen}
      gl={{ antialias: false, powerPreference: "high-performance", alpha: false, stencil: false }}
      camera={{ position: [0, 0, 6], fov: 40, near: 0.1, far: 100 }}
      eventSource={document.body}
      eventPrefix="client"
      resize={{ scroll: false }}
      onCreated={({ gl }) => {
        gl.setClearColor("#000000");
        gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production"; // asking makes the page wait for the graphics chip
      }}
    >
      <ScrollSampler />
      <Pace paused={paused} quality={quality} />
      <Rig />
      <Castle />
      {step > 0 && (
        <>
          <FireSlash />
          <Katana />
          <Eye />
        </>
      )}
      {step > 1 && (
        <>
          <WorkGallery />
          <Particles />
          {snow && !window.matchMedia("(prefers-reduced-motion: reduce)").matches && <Snowfall />}
        </>
      )}
      <Coat quality={quality} whole={step > 1} />
    </Canvas>
  );
}
