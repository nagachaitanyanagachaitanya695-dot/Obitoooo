"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { introAt, preloadIntro, useSound } from "@/lib/sound";
import { TapForSound } from "./SoundButton";
import { appState, markIntroPlayed, SCENE_READY_EVENT, setIntro, shouldPlayIntro } from "@/lib/state";

const DURATION = 6.6; // seconds
const FADE_MS = 1000;
const SCENE_WAIT_MS = 4000;
/** At least so long the offer of sound stands there before the film starts without it. */
const OFFER_MS = 2400;
const TUNNEL_DEPTH = 16;
const PORTAL_RADIUS = 3.1;
const ARMS = 6;
const TWIST = Math.PI * 3.4;

/** Quintic ease: zero velocity and acceleration at both ends, so phases blend without a visible kick. */
function ease(a: number, b: number, t: number) {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * x * (x * (x * 6 - 15) + 10);
}

/* ─── Particles: a spiral galaxy that folds into the dimensional tunnel, entirely on the GPU ─── */
const particleVS = /* glsl */ `
  #define TAU 6.28318530718
  attribute vec2 aRand;
  attribute vec4 aText; // xyz = place in the wordmark, w = 1 when the particle belongs to it
  uniform float uTime, uOpen, uMorph, uText, uTextScale, uFade, uSize;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float arm = floor(position.y * ${ARMS}.0) / ${ARMS}.0 * TAU;
    float scatter = (aRand.x + aRand.y - 1.0);

    // galaxy: a tilted disc, inner orbits faster than outer ones
    float gr = 0.12 + pow(position.x, 0.7) * 3.3;
    float ga = arm + gr * 1.5 + scatter * 0.55 + uTime * 1.1 / (gr + 0.6);
    vec3 galaxy = vec3(cos(ga) * gr, sin(ga) * gr, (position.z - 0.5) * 0.35 / (0.5 + gr));
    float c = cos(-1.12), s = sin(-1.12);
    galaxy.yz = mat2(c, s, -s, c) * galaxy.yz;

    // tunnel: every particle falls down the throat and re-enters at the mouth
    float life = fract(position.x + uTime * (0.035 + aRand.y * 0.03));
    float wall = ${PORTAL_RADIUS.toFixed(2)} * (1.0 - 0.72 * pow(life, 0.75)) + (position.z - 0.5) * 0.75 * (1.0 - life);
    float ta = arm + life * ${TWIST.toFixed(3)} + scatter * 0.26 + uTime * 0.45;
    vec3 tunnel = vec3(cos(ta) * wall, sin(ta) * wall, 1.0 - life * ${(TUNNEL_DEPTH + 1).toFixed(1)});

    float delay = position.x * 0.45;
    float m = smoothstep(delay, delay + 0.55, uMorph);
    float open = smoothstep(delay, delay + 0.55, uOpen);
    vec3 p = mix(galaxy, tunnel, m) * mix(0.02, 1.0, open);

    // wordmark: particles leave the tunnel on a curved path and settle into the letters
    float td = aRand.y * 0.4;
    float word = smoothstep(td, td + 0.6, uText) * aText.w;
    vec3 letter = aText.xyz * uTextScale;
    letter += 0.012 * sin(uTime * vec3(1.7, 2.1, 1.3) + aRand.xyx * TAU);
    float sway = sin(uTime * 0.7) * 0.28;
    letter.xz = mat2(cos(sway), sin(sway), -sin(sway), cos(sway)) * letter.xz;
    letter.z += 1.0;
    float curl = (1.0 - word) * 2.2 * step(0.0001, word);
    p = mix(p, letter, word);
    p.xy = mat2(cos(curl * word), sin(curl * word), -sin(curl * word), cos(curl * word)) * p.xy;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float dist = max(-mv.z, 0.2);
    gl_PointSize = clamp(uSize * (0.5 + aRand.x * aRand.x * 1.3) / dist, 1.0, uSize * 0.45) * mix(1.0, 0.62, word);

    float ends = smoothstep(0.0, 0.07, life) * (1.0 - smoothstep(0.8, 1.0, life));
    float heat = mix(1.0 - smoothstep(0.0, 1.8, gr), 0.35 * (1.0 - life), m);
    heat = max(heat, step(0.955, aRand.y) * 0.9);
    vColor = mix(vec3(0.85, 0.035, 0.08), vec3(1.0, 0.55, 0.36), heat);
    vec3 ink = mix(vec3(1.0, 0.16, 0.14), vec3(1.0, 0.86, 0.74), smoothstep(-0.8, 0.8, aText.y + scatter * 0.5));
    float glint = exp(-pow((aText.x - (fract(uTime * 0.28) * 7.0 - 3.5)) * 2.2, 2.0));
    vColor = mix(vColor, ink * (0.85 + glint * 1.6), word);
    float behind = 1.0 - 0.7 * uText * (1.0 - aText.w);
    vAlpha = open * mix(mix(0.8, ends, m) * behind, 0.95, word) * uFade * smoothstep(0.2, 1.4, dist);
  }
`;

const particleFS = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = max(0.0, 1.0 - d);
    gl_FragColor = vec4(vColor, a * a * vAlpha);
  }
`;

/** Samples the KNC wordmark into particle targets: xyz position plus a flag for membership. */
function wordmarkTargets(count: number) {
  const w = 480, h = 200;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const family = getComputedStyle(document.documentElement).getPropertyValue("--font-anton") || "Impact";
  ctx.font = `190px ${family}, Impact, sans-serif`;
  ctx.letterSpacing = "18px";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("KNC", w / 2 + 9, h / 2 + 6);
  const data = ctx.getImageData(0, 0, w, h).data;
  const inside = (x: number, y: number) => data[(y * w + x) * 4 + 3] > 128;
  const fill: number[] = [], edge: number[] = [];
  let min = w, max = 0;
  for (let y = 2; y < h - 2; y++)
    for (let x = 2; x < w - 2; x++) {
      if (!inside(x, y)) continue;
      min = Math.min(min, x);
      max = Math.max(max, x);
      const isEdge = !inside(x - 2, y) || !inside(x + 2, y) || !inside(x, y - 2) || !inside(x, y + 2);
      (isEdge ? edge : fill).push(x, y);
    }
  const out = new Float32Array(count * 4);
  if (!fill.length) return { targets: out, width: 1 };
  const unit = 1.7 / 170;
  for (let i = 0; i < count; i++) {
    if (Math.random() > 0.6) continue;
    const onEdge = Math.random() < 0.5; // half the particles trace the outline so the letters stay crisp
    const src = onEdge ? edge : fill;
    const j = Math.floor(Math.random() * (src.length / 2)) * 2;
    out[i * 4] = (src[j] + Math.random() - (min + max) / 2) * unit;
    out[i * 4 + 1] = -(src[j + 1] + Math.random() - h / 2) * unit;
    out[i * 4 + 2] = (Math.random() - 0.5) * (onEdge ? 0.26 : 0.14);
    out[i * 4 + 3] = 1;
  }
  return { targets: out, width: (max - min) * unit };
}

export default function CinematicIntro() {
  const [phase, setPhase] = useState<"idle" | "playing" | "exit" | "done">("idle");
  const mount = useRef<HTMLDivElement>(null);
  const [offer, setOffer] = useState(false);
  const loud = useSound();
  const go = useRef(() => {});
  useEffect(() => {
    if (loud) go.current(); // no need to wait any longer
  }, [loud]);

  // Wait for the homepage scene to compile its shaders first: that work would freeze the intro.
  useEffect(() => {
    if (!shouldPlayIntro()) {
      setIntro("done");
      return;
    }
    preloadIntro();
    const shown = requestAnimationFrame(() => setOffer(true));
    let scene = appState.sceneReady;
    let offered = false;
    const start = () => {
      stop();
      if (shouldPlayIntro()) setPhase("playing");
    };
    const next = () => scene && offered && start();
    const ready = () => {
      scene = true;
      next();
    };
    go.current = () => {
      offered = true;
      next();
    };
    const wait = setTimeout(() => go.current(), OFFER_MS);
    const late = setTimeout(start, SCENE_WAIT_MS);
    const stop = () => {
      clearTimeout(wait);
      clearTimeout(late);
      go.current = () => {};
      window.removeEventListener(SCENE_READY_EVENT, ready);
    };
    window.addEventListener(SCENE_READY_EVENT, ready);
    return () => {
      cancelAnimationFrame(shown);
      stop();
    };
  }, []);

  useEffect(() => {
    if (phase === "playing") setIntro("playing");
    if (phase !== "exit") return;
    markIntroPlayed();
    setIntro("done");
    const t = setTimeout(() => setPhase("done"), FADE_MS);
    return () => clearTimeout(t);
  }, [phase]);

  const active = phase === "playing" || phase === "exit";
  const stopped = useRef(false);
  useEffect(() => {
    stopped.current = phase === "exit";
  }, [phase]);

  useEffect(() => {
    const el = mount.current;
    if (!active || !el) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance", stencil: false });
    } catch {
      const id = requestAnimationFrame(() => setPhase("exit"));
      return () => cancelAnimationFrame(id);
    }
    const mobile = window.innerWidth < 768;
    let dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 1);
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 60);
    const disposables: { dispose(): void }[] = [];
    const own = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);

    const vortex = new THREE.Group();
    scene.add(vortex);

    const count = mobile ? 16000 : 42000;
    const seeds = new Float32Array(count * 3).map(() => Math.random());
    const rand = new Float32Array(count * 2).map(() => Math.random());
    const pGeo = own(new THREE.BufferGeometry());
    pGeo.setAttribute("position", new THREE.BufferAttribute(seeds, 3));
    pGeo.setAttribute("aRand", new THREE.BufferAttribute(rand, 2));
    const wordmark = wordmarkTargets(count);
    pGeo.setAttribute("aText", new THREE.BufferAttribute(wordmark.targets, 4));
    const pMat = own(
      new THREE.ShaderMaterial({
        vertexShader: particleVS,
        fragmentShader: particleFS,
        uniforms: { uTime: { value: 0 }, uOpen: { value: 0 }, uMorph: { value: 0 }, uText: { value: 0 }, uTextScale: { value: 1 }, uFade: { value: 1 }, uSize: { value: 1 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    const points = new THREE.Points(pGeo, pMat);
    points.frustumCulled = false;
    vortex.add(points);

    const resize = () => {
      const w = window.innerWidth, h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h);
      pMat.uniforms.uSize.value = h * dpr * 0.052;
      const visibleWidth = 2 * 6 * Math.tan(THREE.MathUtils.degToRad(25)) * camera.aspect;
      const fit = camera.aspect < 0.8 ? 0.82 : 1;
      vortex.scale.setScalar(fit);
      pMat.uniforms.uTextScale.value = Math.min(1.25, (visibleWidth * 0.84) / wordmark.width) / fit;
    };
    resize();
    window.addEventListener("resize", resize);

    const update = (time: number) => {
      const k = time / DURATION;
      const push = ease(0.68, 1, k);
      const fade = 1 - ease(0.88, 1, k);

      pMat.uniforms.uTime.value = time;
      pMat.uniforms.uOpen.value = ease(-0.06, 0.26, k);
      pMat.uniforms.uMorph.value = ease(0.18, 0.55, k);
      pMat.uniforms.uFade.value = fade;
      pMat.uniforms.uText.value = ease(0.36, 0.6, k) * (1 - ease(0.72, 0.9, k));

      camera.position.set(Math.sin(time * 0.5) * 0.12, Math.cos(time * 0.4) * 0.1, 7 - push * 13);
      camera.rotation.z = push * 0.5;
    };

    let raf = 0, disposed = false, last = 0, time = 0, slow = 0, frames = 0;
    const loop = (now: number) => {
      if (disposed || stopped.current) return;
      raf = requestAnimationFrame(loop);
      const dt = (now - last) / 1000;
      last = now;
      // A dropped frame slows the film for an instant instead of making it jump.
      time += Math.min(dt, 1 / 20);
      update(time);
      introAt(time);
      renderer.render(scene, camera);

      slow += dt;
      if (++frames === 24) {
        if (slow / frames > 1 / 48 && dpr > 0.75) {
          dpr = Math.max(0.75, dpr - 0.25);
          resize();
        }
        slow = frames = 0;
      }
      if (time >= DURATION) setPhase("exit");
    };

    // Compile and upload everything before the clock starts.
    update(DURATION * 0.6);
    renderer.compileAsync(scene, camera).then(() => {
      if (disposed) return;
      renderer.render(scene, camera);
      update(0);
      renderer.render(scene, camera);
      raf = requestAnimationFrame((now) => {
        last = now;
        loop(now);
      });
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [active]);

  if (!active) return offer && phase === "idle" ? <TapForSound /> : null;

  return (
    <>
    {phase === "playing" && <TapForSound />}
    <div
      aria-hidden
      data-intro
      className="fixed inset-0 z-[300] touch-none bg-black"
      style={{
        opacity: phase === "exit" ? 0 : 1,
        transition: `opacity ${FADE_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`,
        pointerEvents: phase === "exit" ? "none" : "auto",
        willChange: "opacity",
      }}
    >
      <div ref={mount} className="absolute inset-0" />
    </div>
    </>
  );
}
