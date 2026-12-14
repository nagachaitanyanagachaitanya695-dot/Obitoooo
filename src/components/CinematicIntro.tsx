"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { INTRO_KEY, introHandoff } from "@/lib/state";

/**
 * Kamui intro, played once per visit:
 *   a small Kamui swirl appears → it opens wide → it twists shut, and the site shows
 *   through around it as it closes.
 * Light on purpose: one full-screen shader quad and nothing else.
 */
const TOTAL_DURATION = 4200;
const FADE_MS = 300;

function smoothstep(a: number, b: number, t: number): number {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}

const kamuiVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const kamuiFragment = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform float uAspect;
  uniform float uOpen;    // swirl radius (in half screen heights)
  uniform float uTwist;   // extra spin while it closes
  uniform float uRipple;  // space warping around it
  uniform float uFlash;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    p.x *= uAspect;
    float r = length(p);
    float a = atan(p.y, p.x);
    float rn = r / max(uOpen, 0.0001);

    // Log spiral that winds tighter toward the centre and spins faster as it closes
    float spin = uTime * (1.4 + uTwist * 5.0);
    float swirl = a * 3.0 + log(rn + 0.02) * (7.0 + uTwist * 8.0) - spin;
    float arms = smoothstep(0.35, 0.95, sin(swirl));
    float soft = smoothstep(-0.3, 1.0, sin(swirl));
    float arms2 = smoothstep(0.6, 1.0, sin(a * 2.0 + log(rn + 0.02) * 4.0 - spin * 0.6 + 1.3));

    float inside = 1.0 - smoothstep(0.9, 1.0, rn);
    float depth = smoothstep(0.0, 0.9, rn);

    vec3 col = mix(vec3(0.01, 0.0, 0.005), vec3(0.16, 0.0, 0.02), depth);
    col += vec3(0.95, 0.06, 0.12) * arms * depth * (0.35 + 0.65 * depth);
    col += vec3(0.15, 0.0, 0.02) * soft * depth;
    col += vec3(0.18, 0.007, 0.02) * arms2 * depth;
    col *= inside;

    // Glowing edge
    float rim = exp(-pow((rn - 0.98) * 7.0, 2.0)) * min(1.0, uOpen * 8.0);
    col += vec3(1.0, 0.18, 0.24) * rim * 0.8;

    // Ripples in the space around it
    float ripple = sin(r * 30.0 - uTime * 6.0 - a * 2.0) * 0.5 + 0.5;
    float fall = exp(-max(rn - 1.0, 0.0) * 2.2) * smoothstep(0.0, 0.05, uOpen);
    float rg = ripple * fall * (1.0 - inside) * uRipple * 0.35;
    col += vec3(0.45, 0.0, 0.06) * rg;

    // Last spark as it shuts
    float fl = uFlash * exp(-r * 7.0);
    col += vec3(1.0, 0.35, 0.4) * fl;

    // Transparent outside the swirl, so the page can show through behind it
    float alpha = clamp(max(max(inside, rim), max(rg * 2.0, fl)), 0.0, 1.0);
    gl_FragColor = vec4(col, alpha);
  }
`;

export default function CinematicIntro() {
  const [phase, setPhase] = useState<"idle" | "playing" | "exit" | "done">("idle");
  const mountRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);

  const finish = useCallback(() => {
    sessionStorage.setItem(INTRO_KEY, "1");
    introHandoff();
    setPhase((p) => (p === "done" ? p : "exit"));
  }, []);

  // Gate: once per visit, never with reduced motion or without WebGL
  useEffect(() => {
    let next: "playing" | "done" = "playing";
    if (sessionStorage.getItem(INTRO_KEY) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) next = "done";
    else {
      const test = document.createElement("canvas");
      if (!(test.getContext("webgl2") || test.getContext("webgl"))) next = "done";
    }
    if (next === "done") {
      sessionStorage.setItem(INTRO_KEY, "1");
      introHandoff();
    }
    const id = requestAnimationFrame(() => setPhase(next));
    return () => cancelAnimationFrame(id);
  }, []);

  // Fade out, then unmount
  useEffect(() => {
    if (phase !== "exit") return;
    const t = setTimeout(() => setPhase("done"), FADE_MS);
    return () => clearTimeout(t);
  }, [phase]);

  const started = phase === "playing" || phase === "exit";
  useEffect(() => {
    if (!started) return;
    const container = mountRef.current;
    if (!container) return;

    const small = window.innerWidth < 768;
    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, premultipliedAlpha: false, powerPreference: "default" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1 : 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.Camera();
    const mat = new THREE.ShaderMaterial({
      vertexShader: kamuiVertex,
      fragmentShader: kamuiFragment,
      uniforms: {
        uTime: { value: 0 },
        uAspect: { value: window.innerWidth / window.innerHeight },
        uOpen: { value: 0 },
        uTwist: { value: 0 },
        uRipple: { value: 0 },
        uFlash: { value: 0 },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    quad.frustumCulled = false;
    scene.add(quad);

    const start = performance.now();
    let frame = 0;
    let handedOff = false;
    let ended = false;

    const tick = () => {
      frame = requestAnimationFrame(tick);
      const elapsed = performance.now() - start;
      const p = Math.min(elapsed / TOTAL_DURATION, 1);

      const appear = smoothstep(0.0, 0.15, p); // a small swirl shows up
      const open = smoothstep(0.15, 0.42, p); // it opens wide
      const close = smoothstep(0.56, 0.86, p); // it twists shut
      const reveal = smoothstep(0.62, 0.92, p); // the site shows through around it
      const flash = smoothstep(0.82, 0.88, p) * (1 - smoothstep(0.88, 0.97, p));

      const s0 = 0.12 * appear;
      const u = mat.uniforms;
      u.uTime.value = elapsed / 1000;
      u.uOpen.value = (s0 + (1.3 - s0) * open) * (1 - close);
      u.uTwist.value = close * 1.8;
      u.uRipple.value = appear * (1 - close);
      u.uFlash.value = flash;
      if (backdropRef.current) backdropRef.current.style.opacity = String(1 - reveal);

      renderer.render(scene, camera);

      // Start the site's own 3D early, so it is there when the Kamui closes
      if (!handedOff && p > 0.35) {
        handedOff = true;
        introHandoff();
      }
      if (!ended && p >= 1) {
        ended = true;
        finish();
      }
    };
    tick();

    const onResize = () => {
      mat.uniforms.uAspect.value = window.innerWidth / window.innerHeight;
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
      quad.geometry.dispose();
      mat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [started, finish]);

  if (phase === "done" || phase === "idle") return null;

  return (
    <div
      className="fixed inset-0 z-[200]"
      style={{
        opacity: phase === "exit" ? 0 : 1,
        transition: `opacity ${FADE_MS}ms ease-out`,
        pointerEvents: phase === "exit" ? "none" : "auto",
      }}
      aria-hidden
    >
      <div ref={backdropRef} className="absolute inset-0 bg-black" />
      <div ref={mountRef} className="absolute inset-0" />
      {phase === "playing" && (
        <button
          onClick={finish}
          className="absolute bottom-8 right-8 z-10 rounded-full border border-bone/20 bg-black/60 px-5 py-2 font-mono text-xs uppercase tracking-[0.25em] text-bone/70 backdrop-blur transition-colors hover:border-blood hover:text-bone"
        >
          Skip Intro
        </button>
      )}
    </div>
  );
}
