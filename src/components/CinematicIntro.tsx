"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { INTRO_KEY, introHandoff } from "@/lib/state";

/**
 * Kamui intro, played once per visit:
 *   a small Kamui swirl appears → it tears open into a portal → KNC comes through →
 *   the portal closes → the Kamui closes, pulling KNC back in → the site shows.
 * Light on purpose: one full-screen shader quad, three extruded letters, two lights.
 */
const TOTAL_DURATION = 6000;
const FADE_MS = 700;

function smoothstep(a: number, b: number, t: number): number {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}
const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);

/* ─── K, N, C letter geometry  ─── */
const H = 1.6, B = 0.24, D = 0.16;

function kShapes(): THREE.Shape[] {
  const s1 = new THREE.Shape();
  s1.moveTo(0, 0); s1.lineTo(B, 0); s1.lineTo(B, H); s1.lineTo(0, H); s1.closePath();
  const s2 = new THREE.Shape();
  const dx = H * 0.5 - B;
  s2.moveTo(B, H * 0.5 - B * 0.5);
  s2.lineTo(B + dx, H); s2.lineTo(B + dx - B * 1.1, H);
  s2.lineTo(B, H * 0.5 + B * 0.3); s2.closePath();
  const s3 = new THREE.Shape();
  s3.moveTo(B, H * 0.5 + B * 0.1);
  s3.lineTo(B + dx + B * 0.2, 0); s3.lineTo(B + dx + B * 1.3, 0);
  s3.lineTo(B, H * 0.5 + B * 0.6); s3.closePath();
  return [s1, s2, s3];
}

function nShapes(): THREE.Shape[] {
  const s1 = new THREE.Shape();
  s1.moveTo(0, 0); s1.lineTo(B, 0); s1.lineTo(B, H); s1.lineTo(0, H); s1.closePath();
  const s2 = new THREE.Shape();
  const w = H * 0.55;
  s2.moveTo(B * 0.5, H); s2.lineTo(B * 1.1, H);
  s2.lineTo(w, B * 0.4); s2.lineTo(w - B * 0.6, 0); s2.closePath();
  const s3 = new THREE.Shape();
  const w2 = H * 0.55;
  s3.moveTo(w2, 0); s3.lineTo(w2 + B, 0); s3.lineTo(w2 + B, H); s3.lineTo(w2, H); s3.closePath();
  return [s1, s2, s3];
}

function cShape(): THREE.Shape {
  const s = new THREE.Shape();
  const r = H * 0.5, t = B;
  const startAngle = -Math.PI * 0.3, endAngle = Math.PI * 0.3;
  for (let i = 0; i <= 32; i++) {
    const a = endAngle + (Math.PI * 2 - (endAngle - startAngle)) * (i / 32);
    const px = r * Math.cos(a), py = r * Math.sin(a) + r;
    if (i === 0) s.moveTo(px, py); else s.lineTo(px, py);
  }
  for (let i = 32; i >= 0; i--) {
    const a = endAngle + (Math.PI * 2 - (endAngle - startAngle)) * (i / 32);
    const ir = r - t;
    const px = ir * Math.cos(a), py = ir * Math.sin(a) + r;
    s.lineTo(px, py);
  }
  s.closePath();
  return s;
}

/* ─── Kamui swirl: drawn on one full-screen quad ─── */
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
  uniform float uOpen;    // portal radius (in half screen heights)
  uniform float uTwist;   // extra spin while closing
  uniform float uRipple;  // space warping around the swirl
  uniform float uFlash;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    p.x *= uAspect;
    float r = length(p);
    float a = atan(p.y, p.x);

    float R = max(uOpen, 0.0001);
    float rn = r / R;

    // Log spiral that winds tighter toward the centre and spins faster as it closes
    float spin = uTime * (1.6 + uTwist * 5.0);
    float swirl = a * 3.0 + log(rn + 0.02) * (5.0 + uTwist * 8.0) - spin;
    float arms = smoothstep(-0.2, 0.7, sin(swirl));
    float arms2 = smoothstep(0.3, 1.0, sin(a * 2.0 + log(rn + 0.02) * 3.0 - spin * 0.7 + 1.7));

    float inside = 1.0 - smoothstep(0.88, 1.0, rn);
    float depth = smoothstep(0.02, 0.75, rn);

    vec3 voidCol = vec3(0.015, 0.0, 0.01);
    vec3 crimson = vec3(0.78, 0.04, 0.09);
    vec3 col = mix(voidCol, crimson * (0.25 + 0.75 * depth), arms * depth);
    col += vec3(0.25, 0.0, 0.03) * arms2 * depth;

    // Bright torn edge of the portal
    float rim = exp(-pow((rn - 0.97) * 9.0, 2.0));
    col = col * inside + vec3(1.0, 0.16, 0.22) * rim * min(1.0, uOpen * 6.0);

    // Ripples in the space around it
    float outside = 1.0 - inside;
    float ripple = sin(r * 34.0 - uTime * 7.0 - a * 2.0) * 0.5 + 0.5;
    float fall = exp(-max(rn - 1.0, 0.0) * 2.5) * smoothstep(0.0, 0.05, uOpen);
    col += vec3(0.35, 0.0, 0.05) * ripple * fall * outside * uRipple;

    // Last spark as the Kamui shuts
    col += vec3(1.0, 0.35, 0.4) * uFlash * exp(-r * 7.0);

    gl_FragColor = vec4(col, 1.0);
  }
`;

/* ─── Main component ─── */
export default function CinematicIntro() {
  const [phase, setPhase] = useState<"idle" | "playing" | "exit" | "done">("idle");
  const [tagline, setTagline] = useState(0);
  const mountRef = useRef<HTMLDivElement>(null);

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

  // Three.js scene: created once when playing starts, kept alive through the fade
  const started = phase === "playing" || phase === "exit";
  useEffect(() => {
    if (!started) return;
    const container = mountRef.current;
    if (!container) return;

    const small = window.innerWidth < 768;
    const dpr = Math.min(window.devicePixelRatio || 1, small ? 1 : 1.5);

    const renderer = new THREE.WebGLRenderer({ antialias: !small, alpha: false, powerPreference: "default" });
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 1);
    renderer.autoClear = true;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 50);
    camera.position.set(0, 0, 6);

    // ── Kamui swirl (background quad, no depth) ──
    const kamuiMat = new THREE.ShaderMaterial({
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
      depthTest: false,
      depthWrite: false,
    });
    const kamui = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), kamuiMat);
    kamui.frustumCulled = false;
    kamui.renderOrder = -1;
    scene.add(kamui);

    // ── KNC letters ──
    const extrude: THREE.ExtrudeGeometryOptions = {
      depth: D,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.015,
      bevelSegments: 1,
      curveSegments: 1,
    };
    const letterMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#d9d0d4"),
      metalness: 0.35,
      roughness: 0.3,
      emissive: new THREE.Color("#ff1020"),
      emissiveIntensity: 0.25,
    });

    const emblem = new THREE.Group();
    const word = new THREE.Group();
    const letters: [THREE.Shape[], number][] = [
      [kShapes(), 1.05],
      [nShapes(), 1.0],
      [[cShape()], 0.88],
    ];
    const gap = 0.18;
        let x = 0;
    for (const [shapes, w] of letters) {
      const g = new THREE.Group();
      for (const s of shapes) g.add(new THREE.Mesh(new THREE.ExtrudeGeometry(s, extrude), letterMat));
      g.position.set(x, -H / 2, -D / 2);
      word.add(g);
      x += w + gap;
    }
    // C is drawn around its own centre, so move its left edge into line, then centre the word
    word.children[2].position.x += H * 0.5;
    const box = new THREE.Box3().setFromObject(word);
    const width = box.max.x - box.min.x;
    word.position.x = -(box.min.x + box.max.x) / 2;
    emblem.add(word);
    emblem.scale.setScalar(0);
    scene.add(emblem);

    // Fit the word to narrow screens
    const fit = () => Math.min(1, (camera.aspect * 2.9) / width);

    // ── Lights ──
    scene.add(new THREE.AmbientLight(0xffffff, 0.35));
    const key = new THREE.DirectionalLight(0xfff0ea, 2.2);
    key.position.set(2, 3, 5);
    scene.add(key);
    const glow = new THREE.PointLight(0xff2030, 0, 12, 1.5);
    glow.position.set(0, 0, -1.5);
    scene.add(glow);

    // ── Animation ──
    const start = performance.now();
    let frame = 0;
    let handedOff = false;
    let ended = false;
    let shownTag = -1;

    const tick = () => {
      frame = requestAnimationFrame(tick);
      const elapsed = performance.now() - start;
      const p = Math.min(elapsed / TOTAL_DURATION, 1);
      const t = elapsed / 1000;

      const appear = smoothstep(0.0, 0.12, p); // small Kamui swirl shows up
      const open = smoothstep(0.12, 0.32, p); // it tears open into a portal
      const emerge = easeOutCubic(smoothstep(0.26, 0.52, p)); // KNC comes through
      const portalClose = smoothstep(0.64, 0.8, p); // portal shrinks back to a Kamui swirl
      const kamuiClose = smoothstep(0.8, 0.93, p); // the Kamui shuts, pulling KNC in
      const flash = smoothstep(0.88, 0.93, p) * (1 - smoothstep(0.93, 0.99, p));

      const small0 = 0.14 * appear;
      const radius = (small0 + (1.15 * fit() + 0.15 - small0) * open) * (1 - portalClose * 0.86) * (1 - kamuiClose);

      const u = kamuiMat.uniforms;
      u.uTime.value = t;
      u.uOpen.value = radius;
      u.uTwist.value = portalClose * 0.5 + kamuiClose * 1.6;
      u.uRipple.value = appear * (1 - kamuiClose);
      u.uFlash.value = flash;

      const s = (0.12 + 0.88 * emerge) * fit() * (1 - smoothstep(0.82, 0.92, p));
      emblem.scale.setScalar(Math.max(s, 0.0001));
      emblem.position.z = -5 + 5.6 * emerge - kamuiClose * 2.5;
      emblem.position.y = Math.sin(t * 0.8) * 0.04;
      emblem.rotation.y = (1 - emerge) * 1.3 + Math.sin(t * 0.6) * 0.06;
      emblem.rotation.z = kamuiClose * kamuiClose * 5;
      letterMat.emissiveIntensity = 0.2 + 0.5 * emerge * (1 - portalClose) + Math.sin(t * 3) * 0.08;
      glow.intensity = 14 * open * (1 - kamuiClose);

      const tag = Math.round(smoothstep(0.46, 0.56, p) * (1 - smoothstep(0.64, 0.72, p)) * 20) / 20;
      if (tag !== shownTag) {
        shownTag = tag;
        setTagline(tag);
      }

      renderer.render(scene, camera);

      // Let the main site's 3D start while the portal winds down
      if (!handedOff && p > 0.7) {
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
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      kamuiMat.uniforms.uAspect.value = camera.aspect;
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
      kamuiMat.dispose();
      letterMat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [started, finish]);

  if (phase === "done" || phase === "idle") return null;

  return (
    <div
      className="fixed inset-0 z-[200] bg-black"
      style={{
        opacity: phase === "exit" ? 0 : 1,
        transition: `opacity ${FADE_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`,
        pointerEvents: phase === "exit" ? "none" : "auto",
      }}
      aria-hidden
    >
      <div ref={mountRef} className="absolute inset-0" />
      <div
        className="pointer-events-none absolute inset-x-0 top-[62%] text-center font-mono text-[10px] uppercase tracking-[0.6em] text-blood sm:text-xs"
        style={{ opacity: tagline }}
      >
        Creative technology studio
      </div>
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
