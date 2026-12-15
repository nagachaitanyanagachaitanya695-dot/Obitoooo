"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { appState, INTRO_KEY, SCENE_READY_EVENT, setIntroHold } from "@/lib/state";

/**
 * Kamui intro, played once per visit:
 *   a small swirl appears → it bursts open with a shockwave and a camera shake →
 *   sparks spiral into it and crystal shards orbit it in 3D → it twists shut,
 *   swallowing the shards, and the site shows through around it.
 * Interactive: the swirl and shards lean toward the pointer or finger, shards push
 * away from it, and a tap sends a pulse through everything.
 * Light on purpose: one shader quad, one points cloud, one instanced mesh.
 */
const TOTAL_DURATION = 5600;
const FADE_MS = 450;

function smoothstep(a: number, b: number, t: number): number {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}
const damp = THREE.MathUtils.damp;
/** Smooth, non-repeating wobble in -1..1 (sum of sines), used for the camera shake. */
const wobble = (t: number, s: number) => (Math.sin(t * 23.1 + s) * 0.5 + Math.sin(t * 37.7 + s * 2.3) * 0.3 + Math.sin(t * 61.3 + s * 4.1) * 0.2);

/* ─── Kamui swirl: full-screen quad ─── */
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
  uniform vec2 uCenter;   // follows the pointer a little
  uniform float uOpen;    // swirl radius (half screen heights)
  uniform float uTwist;   // extra spin while closing / on a tap
  uniform float uRipple;
  uniform float uShock;   // expanding shockwave radius (0 = none)
  uniform float uShockAmt;
  uniform float uFlash;
  varying vec2 vUv;

  vec3 swirlCol(vec2 p) {
    float r = length(p);
    float a = atan(p.y, p.x);
    float rn = r / max(uOpen, 0.0001);
    float spin = uTime * (1.6 + uTwist * 5.0);
    float sw = a * 3.0 + log(rn + 0.02) * (7.0 + uTwist * 8.0) - spin;
    float arms = smoothstep(0.35, 0.95, sin(sw));
    float edge = smoothstep(0.85, 1.0, sin(sw)); // hot leading edge of each arm
    float arms2 = smoothstep(0.6, 1.0, sin(a * 2.0 + log(rn + 0.02) * 4.0 - spin * 0.6 + 1.3));
    float inside = 1.0 - smoothstep(0.9, 1.0, rn);
    float depth = smoothstep(0.0, 0.9, rn);

    // Only the site's black and crimson: brighter crimson on each arm's leading edge
    vec3 col = vec3(0.88, 0.08, 0.17) * arms * depth * (0.3 + 0.7 * depth);
    col += vec3(1.0, 0.16, 0.2) * edge * depth * 0.7;
    col += vec3(0.22, 0.01, 0.03) * arms2 * depth * depth;
    col += vec3(0.9, 0.06, 0.12) * exp(-rn * 14.0) * 0.5 * step(0.01, uOpen);
    return col * inside;
  }

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    p.x *= uAspect;
    p -= uCenter;
    float r = length(p);
    float a = atan(p.y, p.x);

    // Shockwave bends space as it passes
    float sd = r - uShock;
    float wave = exp(-sd * sd * 90.0) * uShockAmt;
    p += normalize(p + 1e-5) * wave * 0.06;

    vec3 col = swirlCol(p);

    float rn = r / max(uOpen, 0.0001);
    float inside = 1.0 - smoothstep(0.9, 1.0, rn);
    float rim = exp(-pow((rn - 0.98) * 7.0, 2.0)) * min(1.0, uOpen * 8.0) * 0.8;
    col += vec3(1.0, 0.1, 0.17) * rim;

    float ripple = sin(r * 30.0 - uTime * 6.0 - a * 2.0) * 0.5 + 0.5;
    float fall = exp(-max(rn - 1.0, 0.0) * 2.2) * smoothstep(0.0, 0.05, uOpen);
    float rg = ripple * fall * (1.0 - inside) * uRipple * 0.35;
    col += vec3(0.5, 0.02, 0.08) * rg;

    // The shockwave ring itself
    col += vec3(0.95, 0.08, 0.16) * wave * 0.9;

    float fl = uFlash * exp(-r * 6.0);
    col += vec3(1.0, 0.12, 0.2) * fl;

    float alpha = clamp(max(max(inside, rim), max(max(rg * 2.0, fl), wave)), 0.0, 1.0);
    gl_FragColor = vec4(col, alpha);
  }
`;

/* ─── Sparks spiralling into the Kamui (all motion on the GPU) ─── */
const sparkVertex = /* glsl */ `
  attribute float aAngle;
  attribute float aSpeed;
  attribute float aSeed;
  uniform float uTime;
  uniform float uOpen;
  uniform float uPull;
  uniform float uPixel;
  varying float vHeat;
  void main() {
    float life = fract(uTime * aSpeed * 0.18 + aSeed);
    float r = mix(4.2, 0.05, pow(life, 1.0 + uPull * 2.0)) * (0.35 + 0.65 * uOpen);
    float ang = aAngle + life * (6.0 + uPull * 10.0) / (r + 0.4);
    vec3 pos = vec3(cos(ang) * r, sin(ang) * r, -1.5 + sin(aSeed * 40.0) * 0.8 - life * 1.5);
    vHeat = life;
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uPixel * (1.5 + aSeed * 2.5) * (1.0 + life) * (6.0 / -mv.z);
  }
`;

const sparkFragment = /* glsl */ `
  uniform float uAlpha;
  varying float vHeat;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = exp(-dot(c, c) * 14.0);
    vec3 col = mix(vec3(0.55, 0.03, 0.08), vec3(1.0, 0.12, 0.2), vHeat);
    gl_FragColor = vec4(col * d, d * uAlpha);
  }
`;

export default function CinematicIntro() {
  const [phase, setPhase] = useState<"idle" | "playing" | "exit" | "done">("idle");
  const mountRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);

  const finish = useCallback(() => {
    sessionStorage.setItem(INTRO_KEY, "1");
    setIntroHold(false);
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
    if (next === "done") sessionStorage.setItem(INTRO_KEY, "1");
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
    const dpr = Math.min(window.devicePixelRatio || 1, small ? 1 : 1.5);
    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, premultipliedAlpha: false, powerPreference: "default" });
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 50);
    camera.position.set(0, 0, 6);

    // ── Kamui swirl ──
    const kamuiMat = new THREE.ShaderMaterial({
      vertexShader: kamuiVertex,
      fragmentShader: kamuiFragment,
      uniforms: {
        uTime: { value: 0 },
        uAspect: { value: camera.aspect },
        uCenter: { value: new THREE.Vector2() },
        uOpen: { value: 0 },
        uTwist: { value: 0 },
        uRipple: { value: 0 },
        uShock: { value: 0 },
        uShockAmt: { value: 0 },
        uFlash: { value: 0 },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), kamuiMat);
    quad.frustumCulled = false;
    quad.renderOrder = -1;
    scene.add(quad);

    // ── Sparks ──
    const sparkCount = small ? 220 : 420;
    const sparkGeo = new THREE.BufferGeometry();
    const ang = new Float32Array(sparkCount);
    const spd = new Float32Array(sparkCount);
    const seed = new Float32Array(sparkCount);
    for (let i = 0; i < sparkCount; i++) {
      ang[i] = Math.random() * Math.PI * 2;
      spd[i] = 0.6 + Math.random() * 1.2;
      seed[i] = Math.random();
    }
    sparkGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(sparkCount * 3), 3));
    sparkGeo.setAttribute("aAngle", new THREE.BufferAttribute(ang, 1));
    sparkGeo.setAttribute("aSpeed", new THREE.BufferAttribute(spd, 1));
    sparkGeo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    const sparkMat = new THREE.ShaderMaterial({
      vertexShader: sparkVertex,
      fragmentShader: sparkFragment,
      uniforms: { uTime: { value: 0 }, uOpen: { value: 0 }, uPull: { value: 0 }, uPixel: { value: dpr }, uAlpha: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sparks = new THREE.Points(sparkGeo, sparkMat);
    sparks.frustumCulled = false;
    scene.add(sparks);

    // ── Crystal shards orbiting in 3D ──
    const shardCount = small ? 14 : 24;
    const shardMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#2a0a10"),
      metalness: 0.55,
      roughness: 0.25,
      emissive: new THREE.Color("#e0152b"),
      emissiveIntensity: 0.35,
      flatShading: true,
    });
    const shards = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.16, 0), shardMat, shardCount);
    shards.frustumCulled = false;
    const shardData = Array.from({ length: shardCount }, () => ({
      r: 1.8 + Math.random() * 2.2,
      a: Math.random() * Math.PI * 2,
      z: -0.6 + Math.random() * 1.8,
      speed: (0.25 + Math.random() * 0.45) * (Math.random() < 0.5 ? 1 : -1),
      spin: new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(2),
      size: 0.6 + Math.random() * 1.1,
      push: new THREE.Vector2(),
    }));
    const shardGroup = new THREE.Group();
    shardGroup.add(shards);
    scene.add(shardGroup);
    const dummy = new THREE.Object3D();

    // ── Lights ──
    scene.add(new THREE.AmbientLight(0xffffff, 0.25));
    const key = new THREE.DirectionalLight(0xffe6dc, 1.6);
    key.position.set(2, 3, 5);
    scene.add(key);
    const core = new THREE.PointLight(0xff3040, 0, 10, 1.6);
    core.position.set(0, 0, -0.5);
    scene.add(core);

    // ── Pointer / touch ──
    const pointer = new THREE.Vector2(); // -1..1, smoothed below
    const target = new THREE.Vector2();
    let pulse = 0;
    const onMove = (e: PointerEvent) => {
      target.set((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
    };
    const onDown = (e: PointerEvent) => {
      onMove(e);
      pulse = 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });

    // ── Animation ──
    // Compile our shaders now, so the first visible frame doesn't hitch
    renderer.compile(scene, camera);
    let start = 0; // set once the main scene has compiled behind the black screen
    let last = 0;
    let frame = 0;
    let released = false;
    let ended = false;
    let waited = 0;
    const begin = () => {
      if (start) return;
      setIntroHold(true); // pause the main scene; it is compiled and waiting
      start = performance.now();
      last = start;
    };
    const onSceneReady = () => requestAnimationFrame(begin);
    if (appState.sceneReady) begin();
    else window.addEventListener(SCENE_READY_EVENT, onSceneReady, { once: true });
    const world = new THREE.Vector3();
    const drift = new THREE.Vector2();

    const tick = () => {
      frame = requestAnimationFrame(tick);
      if (!start) {
        // Never wait more than 2.5s on the main scene
        if (!waited) waited = performance.now();
        if (performance.now() - waited > 2500) begin();
        return;
      }
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const elapsed = now - start;
      const p = Math.min(elapsed / TOTAL_DURATION, 1);
      const t = elapsed / 1000;

      const appear = smoothstep(0.0, 0.16, p);
      const open = smoothstep(0.1, 0.38, p);
      const close = smoothstep(0.6, 0.88, p);
      const reveal = smoothstep(0.64, 0.97, p);
      const flash = smoothstep(0.84, 0.89, p) * (1 - smoothstep(0.89, 0.97, p));
      const burst = smoothstep(0.12, 0.42, p); // shockwave as it bursts open
      const implode = smoothstep(0.86, 1.0, p); // shockwave as it shuts
      pulse *= Math.exp(-3 * dt);

      pointer.x = damp(pointer.x, target.x, 3, dt);
      pointer.y = damp(pointer.y, target.y, 3, dt);

      const s0 = 0.12 * appear;
      const radius = (s0 + (1.3 - s0) * open) * (1 - close) * (1 + pulse * 0.08);
      const u = kamuiMat.uniforms;
      u.uTime.value = t;
      (u.uCenter.value as THREE.Vector2).set(pointer.x * 0.12 * camera.aspect, pointer.y * 0.12);
      u.uOpen.value = radius;
      u.uTwist.value = close * 1.8 + pulse * 0.8;
      u.uRipple.value = appear * (1 - close) + pulse * 0.6;
      if (implode > 0) {
        u.uShock.value = implode * 2.6;
        u.uShockAmt.value = smoothstep(0.86, 0.9, p) * (1 - implode) * 0.9;
      } else {
        u.uShock.value = burst * 2.6;
        u.uShockAmt.value = (1 - burst) * smoothstep(0.1, 0.18, p);
      }
      u.uFlash.value = flash + pulse * 0.3;
      if (backdropRef.current) backdropRef.current.style.opacity = String(1 - reveal);

      // Sparks
      sparkMat.uniforms.uTime.value = t;
      sparkMat.uniforms.uOpen.value = open * (1 - close);
      sparkMat.uniforms.uPull.value = close + pulse;
      sparkMat.uniforms.uAlpha.value = appear * (1 - smoothstep(0.75, 0.9, p));

      // Shards: orbit, lean toward the pointer, push away from it, get swallowed on close
      const live = open * (1 - smoothstep(0.7, 0.9, p));
      shardGroup.rotation.x = damp(shardGroup.rotation.x, -pointer.y * 0.45, 3, dt);
      shardGroup.rotation.y = damp(shardGroup.rotation.y, pointer.x * 0.6, 3, dt);
      const px = pointer.x * 3.2 * camera.aspect;
      const py = pointer.y * 3.2;
      for (let i = 0; i < shardCount; i++) {
        const d = shardData[i];
        d.a += d.speed * dt * (1 + close * 6 + pulse * 3);
        const rr = d.r * (1 - close * 0.95) * (0.6 + 0.4 * open) * (1 + pulse * 0.35);
        world.set(Math.cos(d.a) * rr, Math.sin(d.a) * rr, d.z - close * 2);
        const dx = world.x - px;
        const dy = world.y - py;
        const dist2 = dx * dx + dy * dy;
        const force = Math.exp(-dist2 * 0.8) * 0.9;
        d.push.x = damp(d.push.x, dx * force, 4, dt);
        d.push.y = damp(d.push.y, dy * force, 4, dt);
        dummy.position.set(world.x + d.push.x, world.y + d.push.y, world.z);
        dummy.rotation.set(t * d.spin.x, t * d.spin.y, t * d.spin.z);
        dummy.scale.setScalar(Math.max(d.size * live, 0.0001));
        dummy.updateMatrix();
        shards.setMatrixAt(i, dummy.matrix);
      }
      shards.instanceMatrix.needsUpdate = true;
      shardMat.emissiveIntensity = 0.3 + pulse * 0.8 + Math.sin(t * 4) * 0.08;
      core.intensity = 18 * open * (1 - close) + pulse * 20;

      // Camera: drifts with the pointer and shakes on the burst and the implosion
      const shake = (1 - burst) * smoothstep(0.1, 0.18, p) * 0.06 + smoothstep(0.86, 0.9, p) * (1 - implode) * 0.07 + pulse * 0.03;
      drift.x = damp(drift.x, pointer.x * 0.5, 2.5, dt);
      drift.y = damp(drift.y, pointer.y * 0.35, 2.5, dt);
      camera.position.x = drift.x + wobble(t, 1.7) * shake;
      camera.position.y = drift.y + wobble(t, 4.2) * shake;
      camera.position.z = 6 - open * 0.6 + close * 0.8;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);

      // Let the main scene run again just before the site starts to show through
      if (!released && p > 0.58) {
        released = true;
        setIntroHold(false);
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
      window.removeEventListener(SCENE_READY_EVENT, onSceneReady);
      setIntroHold(false);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      quad.geometry.dispose();
      kamuiMat.dispose();
      sparkGeo.dispose();
      sparkMat.dispose();
      shards.geometry.dispose();
      shardMat.dispose();
      shards.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [started, finish]);

  if (phase === "done" || phase === "idle") return null;

  return (
    <div
      className="fixed inset-0 z-[300] touch-none"
      style={{
        opacity: phase === "exit" ? 0 : 1,
        transition: `opacity ${FADE_MS}ms ease-out`,
        pointerEvents: phase === "exit" ? "none" : "auto",
      }}
      aria-hidden
    >
      <div ref={backdropRef} className="absolute inset-0 bg-black" />
      <div ref={mountRef} className="absolute inset-0" />
    </div>
  );
}
