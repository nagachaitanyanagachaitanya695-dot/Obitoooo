"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { appState } from "@/lib/state";
import { sceneState, smoothstep } from "./sceneState";
import { blendLooks, SectionTracker } from "./sections";
import { useHands } from "./hands";
import { cloudTexture } from "./noise";
import { letterGeometry, type Letter } from "./letterShapes";
import { letterFragment, letterVertex, pageFragment, pageVertex, trailFragment, trailVertex } from "./sliceShaders";

const { damp, clamp, lerp, degToRad } = THREE.MathUtils;
const TAN = Math.tan(degToRad(20));
const PAGE = -9;
const TRAIL = 26;

const BONE = [0.86, 0.74, 0.62];
const RED = [0.82, 0.02, 0.025];
const ORANGE = [1, 0.27, 0.03];
const INK = [0.05, 0.004, 0.012];

// Letter, colours, then its place on the first screen: x and y (parts of half the screen), depth,
// size, lean. First for wide screens, then for phones.
const LETTERS: { name: Letter; face: number[]; side: number[]; wide: number[]; phone: number[] }[] = [
  { name: "go", face: BONE, side: RED, wide: [0.12, 0.62, -2.4, 0.72, 0.16], phone: [-0.68, 0.03, -2.2, 0.55, 0.2] },
  { name: "go", face: BONE, side: RED, wide: [0.44, 0.44, -2, 0.94, 0.04], phone: [-0.02, -0.06, -2.4, 0.66, 0.04] },
  { name: "go", face: BONE, side: RED, wide: [0.85, 0.44, -1.5, 1.0, -0.12], phone: [0.66, -0.2, -1.9, 0.74, -0.14] },
  { name: "do", face: ORANGE, side: RED, wide: [0.72, -0.2, -1.7, 0.92, -0.1], phone: [-0.72, -0.24, -1.8, 0.5, -0.1] },
  { name: "bang", face: RED, side: INK, wide: [1.02, -0.2, -2.6, 0.9, -0.25], phone: [0.86, 0.3, -2.4, 0.6, -0.25] },
  { name: "do", face: RED, side: INK, wide: [0.0, -0.8, -5, 0.9, 0.25], phone: [-0.1, -0.62, -4, 0.62, 0.2] },
  { name: "ba", face: BONE, side: ORANGE, wide: [0.24, -0.42, -4.4, 0.95, 0.12], phone: [0.75, 0.72, -5, 0.7, 0.1] },
  { name: "n", face: BONE, side: ORANGE, wide: [0.4, -0.86, -4, 0.95, -0.08], phone: [-0.85, 0.75, -5, 0.7, -0.1] },
  { name: "go", face: INK, side: RED, wide: [1.0, -0.36, -4.6, 1.1, 0.1], phone: [0.8, -0.75, -4.6, 0.8, 0.1] },
];

// Each section: middle of the speed lines (x, y), size of the calm middle, brightness
const WIDE = [
  [0.66, 0.06, 3.3, 1],
  [0, 0, 6.6, 0.5],
  [0, 0, 7, 0.5],
  [-0.3, 0, 6.5, 0.42],
  [0.4, 0, 6.5, 0.42],
  [0, 0, 7, 0.38],
  [0, 0, 7, 0.36],
  [0.5, 0, 6, 0.42],
  [-0.4, 0, 6.5, 0.36],
  [0, 0, 7, 0.36],
  [-0.5, 0, 6, 0.38],
  [0, 0, 7, 0.34],
  [0, 0, 7, 0.34],
  [0, -0.2, 5.2, 0.6],
];
const PHONE = WIDE.map(([, y, size, level], i) => (i === 0 ? [0.14, -0.12, 2.25, 1] : i === 13 ? [0, -0.15, 3.4, 0.75] : [0, y, size * 0.72, level * 0.9]));

const hash = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

type Body = {
  p: THREE.Vector3;
  v: THREE.Vector3;
  r: THREE.Vector3; // lean
  w: THREE.Vector3; // spin
  size: number;
  cut: number;
  cutV: number;
  left: number; // seconds until the halves join again
  heat: number;
  inside: null | { x: number; y: number };
};

/**
 * Giant manga sound letters over a page of speed lines. The finger is a blade: swipe through a
 * letter and it falls into two halves along that cut, then snaps together again.
 */
export default function Slice() {
  const hands = useHands();
  const wide = useThree((s) => s.size.width / s.size.height > 1.1);
  const groups = useRef<(THREE.Group | null)[]>([]);
  const gl = useMemo(() => {
    const noise = cloudTexture();
    const level = { value: 0 };
    const px = { value: 7 };
    const names = [...new Set(LETTERS.map((l) => l.name))];
    const fill = Object.fromEntries(names.map((n) => [n, letterGeometry(n, 0.34)]));
    const outline = Object.fromEntries(names.map((n) => [n, letterGeometry(n, 0.36, 0.055)]));
    const letters = LETTERS.map((l) => {
      const shared = {
        uCut: { value: new THREE.Vector4(0.7, 0.7, 0, 0) },
        uFace: { value: new THREE.Vector3(...l.face) },
        uSide: { value: new THREE.Vector3(...l.side) },
        uHeat: { value: 0 },
        uLevel: { value: 0 },
        uPx: px,
      };
      const make = (o: number, side: THREE.Side) =>
        new THREE.ShaderMaterial({ vertexShader: letterVertex, fragmentShader: letterFragment, side, uniforms: { ...shared, uOutline: { value: o } } });
      return { shared, front: make(0, THREE.DoubleSide), back: make(1, THREE.BackSide) };
    });
    const page = new THREE.ShaderMaterial({
      vertexShader: pageVertex,
      fragmentShader: pageFragment,
      depthWrite: false,
      uniforms: {
        uNoise: { value: noise },
        uAim: { value: new THREE.Vector3(0, 0, 4) },
        uHit: { value: new THREE.Vector4(0, 0, 9, 0) },
        uTime: { value: 0 },
        uLevel: level,
        uRush: { value: 0 },
        uScroll: { value: 0 },
      },
    });
    const blade = new THREE.BufferGeometry();
    blade.setAttribute("position", new THREE.BufferAttribute(new Float32Array(TRAIL * 6), 3).setUsage(THREE.DynamicDrawUsage));
    blade.setAttribute("aInk", new THREE.BufferAttribute(new Float32Array(TRAIL * 4), 2).setUsage(THREE.DynamicDrawUsage));
    const index: number[] = [];
    for (let i = 0; i < TRAIL - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    blade.setIndex(index);
    const steel = new THREE.ShaderMaterial({ vertexShader: trailVertex, fragmentShader: trailFragment, side: THREE.DoubleSide, uniforms: { uLevel: { value: 1 } } });
    return { noise, level, px, fill, outline, letters, page, blade, steel };
  }, []);
  useEffect(
    () => () => {
      gl.noise.dispose();
      for (const g of [...Object.values(gl.fill), ...Object.values(gl.outline), gl.blade]) g.dispose();
      for (const l of gl.letters) {
        l.front.dispose();
        l.back.dispose();
      }
      gl.page.dispose();
      gl.steel.dispose();
    },
    [gl],
  );

  const mesh = useRef<THREE.Mesh>(null);
  const sim = useRef({
    tracker: new SectionTracker(),
    look: [] as number[],
    bodies: LETTERS.map(
      (_, i): Body => ({
        p: new THREE.Vector3((hash(i) - 0.5) * 12, (hash(i + 4) - 0.5) * 9, 3),
        v: new THREE.Vector3(),
        r: new THREE.Vector3(),
        w: new THREE.Vector3(),
        size: 0.01,
        cut: 0,
        cutV: 0,
        left: 0,
        heat: 0,
        inside: null,
      }),
    ),
    trail: [] as { x: number; y: number; age: number }[],
    x: 0,
    y: 0,
    swing: false,
    orb: { y: 0, r: 0, age: Infinity },
  });

  useFrame((state, delta) => {
    const S = sim.current;
    const h = hands.current;
    const s = sceneState;
    const dt = Math.min(delta, 0.033);
    const u = gl.page.uniforms;
    const t = (u.uTime.value += dt);
    const aspect = state.size.width / state.size.height;
    const at = S.tracker.update(delta);
    const [ax, ay, calm, level] = blendLooks(wide ? WIDE : PHONE, at, S.look);
    const nx = state.pointer.x;
    const ny = state.pointer.y;

    const hit = (x: number, y: number) => {
      const half = (6 - PAGE) * TAN;
      (u.uHit.value as THREE.Vector4).set(x * half * aspect, y * half, 0, 1);
    };
    /** Cuts letter `i` along a line, given in the letter's own flat space. */
    const slice = (i: number, x0: number, y0: number, x1: number, y1: number, power: number) => {
      const b = S.bodies[i];
      const cut = gl.letters[i].shared.uCut.value;
      const l = Math.hypot(x1 - x0, y1 - y0) || 1;
      cut.x = -(y1 - y0) / l;
      cut.y = (x1 - x0) / l;
      cut.z = clamp(cut.x * x0 + cut.y * y0, -0.3, 0.3);
      b.cutV = 9;
      b.left = 1.15;
      b.heat = 1;
      b.v.x += ((x1 - x0) / l) * power;
      b.v.y += ((y1 - y0) / l) * power;
      b.w.z += (hash(t + i) - 0.5) * 7;
      b.w.y += (hash(t + i + 3) - 0.5) * 7;
    };
    /** From the screen to a letter's own flat space. */
    const local = (b: Body, sx: number, sy: number) => {
      const half = (6 - b.p.z) * TAN;
      const dx = (sx * half * aspect - b.p.x) / b.size;
      const dy = (sy * half - b.p.y) / b.size;
      const c = Math.cos(-b.r.z);
      const q = Math.sin(-b.r.z);
      return { x: dx * c - dy * q, y: dx * q + dy * c };
    };

    // ---------- the finger is the blade
    const jump = Math.hypot((nx - S.x) * aspect, ny - S.y);
    const speed = jump / dt;
    if (jump > 1.1) {
      S.trail.length = 0;
      for (const b of S.bodies) b.inside = null;
    } else if (h.active > 0 && jump > 0.002) {
      S.trail.unshift({ x: nx, y: ny, age: 0 });
      if (S.trail.length > TRAIL) S.trail.pop();
      S.bodies.forEach((b, i) => {
        if (b.left > 0.2) return;
        // walk along this frame's movement, so quick swipes never pass through a letter
        for (let k = 1; k <= 5; k++) {
          const q = local(b, lerp(S.x, nx, k / 5), lerp(S.y, ny, k / 5));
          const near = q.x * q.x + q.y * q.y < 0.5;
          if (near && !b.inside) b.inside = q;
          else if (!near && b.inside) {
            const from = b.inside;
            b.inside = null;
            if (speed > 1.1 && Math.hypot(q.x - from.x, q.y - from.y) > 0.55) {
              slice(i, from.x, from.y, q.x, q.y, 1.6);
              hit(nx, ny);
              return;
            }
          }
        }
      });
    }
    S.x = nx;
    S.y = ny;
    h.dx = h.dy = 0;
    h.active = Math.max(0, h.active - dt);
    if (h.tap) {
      const x = (h.tap.x / window.innerWidth) * 2 - 1;
      const y = 1 - (h.tap.y / window.innerHeight) * 2;
      h.tap = null;
      hit(x, y);
      S.bodies.forEach((b, i) => {
        const q = local(b, x, y);
        const d = Math.hypot(q.x, q.y);
        if (d < 0.8) {
          const a = hash(t + i) * 6.28;
          slice(i, q.x * 0.3 - Math.cos(a), q.y * 0.3 - Math.sin(a), q.x * 0.3 + Math.cos(a), q.y * 0.3 + Math.sin(a), 0.6);
        } else {
          const push = 3.2 / (0.5 + d);
          b.v.x -= (q.x / d) * push;
          b.v.y -= (q.y / d) * push;
          b.w.z += (hash(i + t) - 0.5) * push * 3;
        }
      });
    }

    // the katana's own swing cuts everything at once
    const swing = at > 0.06;
    if (swing && !S.swing && !s.sub) {
      S.bodies.forEach((_, i) => slice(i, 0.8, 0.45, -0.8, -0.45, 1.4));
      hit(wide ? 0.4 : 0, 0);
    }
    S.swing = swing;

    // ---------- where the letters belong
    const last = smoothstep(12.2, 13, at);
    if (last > 0 && ++S.orb.age > 15) {
      const box = document.querySelector("#contact .btn-orb")?.getBoundingClientRect();
      if (box) S.orb = { y: box.top + box.height / 2 + window.scrollY, r: box.height / 2, age: 0 };
    }
    const place = (i: number, k: number, out: THREE.Vector3) => {
      const spot = wide ? LETTERS[i].wide : LETTERS[i].phone;
      if (k === 0) {
        const half = (6 - spot[2]) * TAN;
        out.set(spot[0] * half * aspect, spot[1] * half, spot[2]);
        return spot[3];
      }
      if (k === 13 && S.orb.r) {
        const z = -2.2;
        const half = (6 - z) * TAN;
        const px = (half * 2) / window.innerHeight;
        const a = (i / LETTERS.length) * Math.PI * 2 + t * 0.2;
        const r = S.orb.r * px * (wide ? 2.3 : 1.7);
        out.set(Math.cos(a) * r * (wide ? 1.4 : 1), half - (S.orb.y - s.y) * px + Math.sin(a) * r, z);
        return wide ? 0.62 : 0.34;
      }
      // elsewhere they hang at the edges, so the words stay clear
      const z = -2.6 - hash(i * 3.1 + k) * 3.2;
      const half = (6 - z) * TAN;
      const side = (i + k) % 2 ? 1 : -1;
      const y = (((i + 0.5) / LETTERS.length) * 2 - 1) * 0.92 * (k % 2 ? 1 : -1);
      out.set(side * half * aspect * ((wide ? 0.72 : 0.8) + hash(i * 2.3 + k * 1.7) * 0.24) * (1 + s.workVis * 0.35), y * half, z);
      return wide ? 0.72 : 0.42;
    };

    const goal = new THREE.Vector3();
    const goalB = new THREE.Vector3();
    const k0 = Math.min(Math.floor(at), 13);
    const mix = at - k0;
    const bright = (1 - s.workVis * 0.3) * (s.sub ? 0.8 : 1) * (appState.ready ? 1 : 0);
    S.bodies.forEach((b, i) => {
      const g = groups.current[i];
      if (!g) return;
      const z0 = place(i, k0, goal);
      const z1 = place(i, Math.min(k0 + 1, 13), goalB);
      goal.lerp(goalB, mix);
      // menacing letters tremble
      const shake = 0.022;
      const beat = Math.floor(t * 12);
      goal.x += Math.sin(t * 0.7 + i * 2) * 0.05;
      goal.y += Math.cos(t * 0.6 + i * 1.3) * 0.07 + clamp(s.vel, -3000, 3000) * 0.00012 * (1 + hash(i));
      const lean = (wide ? LETTERS[i].wide : LETTERS[i].phone)[4];

      b.v.x += (goal.x - b.p.x) * 26 * dt;
      b.v.y += (goal.y - b.p.y) * 26 * dt;
      b.v.z += (goal.z - b.p.z) * 26 * dt;
      b.v.multiplyScalar(Math.exp(-5.4 * dt));
      b.p.addScaledVector(b.v, dt);
      b.size = damp(b.size, lerp(z0, z1, mix) * (appState.ready ? 1 : 0.01), 4, dt);

      const want = [-ny * 0.22 + Math.sin(t * 0.5 + i) * 0.08, nx * 0.4 - b.p.x * 0.07 + Math.sin(t * 0.43 + i * 2) * 0.16, lean];
      (["x", "y", "z"] as const).forEach((q, j) => {
        b.w[q] += (want[j] - b.r[q]) * 30 * dt;
        b.w[q] *= Math.exp(-4.6 * dt);
        b.r[q] += b.w[q] * dt;
      });

      // open, hang there, then snap shut
      b.left = Math.max(0, b.left - dt);
      const open = b.left > 0 ? 1 : 0;
      b.cutV += ((open - b.cut) * (open ? 46 : 150) - b.cutV * (open ? 8 : 15)) * dt;
      b.cut = Math.max(0, b.cut + b.cutV * dt);
      b.heat = damp(b.heat, 0, 1.7, dt);
      const m = gl.letters[i].shared;
      m.uCut.value.w = b.cut;
      m.uHeat.value = b.heat;
      const depth = clamp(1.25 + b.p.z * 0.14, 0.4, 1);
      m.uLevel.value = damp(m.uLevel.value, bright * depth * lerp(1, level * 1.25, Math.min(at, 1)), 4, dt);

      g.position.set(b.p.x + (hash(beat + i * 7) - 0.5) * shake, b.p.y + (hash(beat + i * 13) - 0.5) * shake, b.p.z);
      g.rotation.set(b.r.x, b.r.y, b.r.z);
      g.scale.setScalar(Math.max(b.size, 0.001));
    });

    // ---------- the blade's trail
    for (const q of S.trail) q.age += dt * 4.2;
    while (S.trail.length && S.trail[S.trail.length - 1].age > 1) S.trail.pop();
    const n = S.trail.length;
    if (mesh.current) {
      mesh.current.visible = n > 2;
      if (n > 2) {
        const pos = gl.blade.attributes.position as THREE.BufferAttribute;
        const ink = gl.blade.attributes.aInk as THREE.BufferAttribute;
        const z = 1.4;
        const half = (6 - z) * TAN;
        for (let i = 0; i < TRAIL; i++) {
          const a = S.trail[Math.min(i, n - 1)];
          const p0 = S.trail[Math.max(Math.min(i, n - 1) - 1, 0)];
          const p1 = S.trail[Math.min(i + 1, n - 1)];
          const dx = (p0.x - p1.x) * aspect;
          const dy = p0.y - p1.y;
          const l = Math.hypot(dx, dy) || 1;
          for (let k = 0; k < 2; k++) {
            const w = (k ? 1 : -1) * (wide ? 0.055 : 0.04);
            pos.setXYZ(i * 2 + k, a.x * half * aspect - (dy / l) * w, a.y * half + (dx / l) * w, z);
            ink.setXY(i * 2 + k, Math.max(a.age, i / (n - 1)), k ? 1 : -1);
          }
        }
        pos.needsUpdate = ink.needsUpdate = true;
      }
    }

    // ---------- the page
    const half = (6 - PAGE) * TAN;
    let ty = ay * half;
    if (last > 0 && S.orb.r) ty = lerp(ty, half - ((S.orb.y - s.y) * half * 2) / window.innerHeight, last);
    const aim = u.uAim.value as THREE.Vector3;
    aim.set(damp(aim.x, ax * half * aspect + nx * 0.4, 4, dt), damp(aim.y, ty + ny * 0.3, 4, dt), damp(aim.z, calm, 4, dt));
    const v = u.uHit.value as THREE.Vector4;
    v.z += dt;
    if (v.z > 0.5) v.w = 0;
    u.uRush.value = damp(u.uRush.value, Math.min(Math.abs(s.vel) / 1400, 1) + (v.w ? 0.7 : 0), 7, dt);
    u.uScroll.value = -s.h * 0.8;
    gl.px.value = 6.5 * state.gl.getPixelRatio();
    gl.level.value = damp(gl.level.value, level * bright, 3, dt);
  });

  return (
    <>
      <mesh position={[0, 0, PAGE]} material={gl.page} frustumCulled={false} renderOrder={-10}>
        <planeGeometry args={[48, 20]} />
      </mesh>
      {LETTERS.map((l, i) => (
        <group
          key={i}
          ref={(g) => {
            groups.current[i] = g;
          }}
        >
          <mesh geometry={gl.outline[l.name]} material={gl.letters[i].back} frustumCulled={false} />
          <mesh geometry={gl.fill[l.name]} material={gl.letters[i].front} frustumCulled={false} />
        </group>
      ))}
      <mesh ref={mesh} geometry={gl.blade} material={gl.steel} frustumCulled={false} renderOrder={5} />
    </>
  );
}
