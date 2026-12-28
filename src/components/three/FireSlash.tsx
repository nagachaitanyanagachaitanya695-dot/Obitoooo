"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { appState } from "@/lib/state";
import { sceneState, smoothstep } from "./sceneState";
import { blendLooks, SectionTracker } from "./sections";
import { useHands } from "./hands";
import { cloudTexture } from "./noise";
import { flame } from "./flame";
import { strike } from "@/lib/sound";
import { emberFragment, emberVertex, strokeFragment, strokeVertex } from "./slashShaders";

const { damp, clamp, lerp, degToRad } = THREE.MathUtils;
const TAN = Math.tan(degToRad(20));

type Element = { tone: [number, number, number][]; kind: [number, number, number] };
// Colours from dark to light; foam, jagged, swirl.
const FIRE: Element = { tone: [[0.2, 0, 0.012], [0.78, 0.018, 0.016], [1, 0.16, 0.012], [1, 0.48, 0.05], [1, 0.86, 0.5]], kind: [0, 0, 0] };
const WATER: Element = { tone: [[0.004, 0.016, 0.075], [0.004, 0.05, 0.36], [0.01, 0.17, 0.8], [0.12, 0.55, 1], [0.8, 0.95, 1]], kind: [1, 0, 0] };
const THUNDER: Element = { tone: [[0.13, 0.045, 0], [0.86, 0.36, 0.004], [1, 0.74, 0.02], [1, 0.95, 0.34], [1, 1, 0.92]], kind: [0, 1, 0] };
const BLOSSOM: Element = { tone: [[0.12, 0, 0.05], [0.55, 0.012, 0.15], [0.95, 0.12, 0.3], [1, 0.42, 0.55], [1, 0.88, 0.9]], kind: [0, 0, 1] };
const VIOLET: Element = { tone: [[0.03, 0, 0.1], [0.16, 0.012, 0.5], [0.4, 0.07, 0.95], [0.66, 0.36, 1], [0.95, 0.86, 1]], kind: [0, 0.6, 0] };
const WIND: Element = { tone: [[0, 0.04, 0.04], [0.004, 0.2, 0.2], [0.012, 0.52, 0.45], [0.25, 0.9, 0.7], [0.88, 1, 0.95]], kind: [1, 0, 0] };
/** Two elements at a time fight around the blade. Every tap brings the next pair. */
const PAIRS: [Element, Element][] = [
  [FIRE, WATER],
  [THUNDER, VIOLET],
  [BLOSSOM, WIND],
];

// Each section: the loop the fire runs (centre x and y, half width and height, as parts of the
// screen), brightness
const WIDE = [
  [0.5, 0.04, 0.3, 0.9, 1],
  [0, 0, 1.02, 0.95, 0.5],
  [0, 0, 1.12, 1.08, 0.28],
  [0, 0, 1.02, 0.95, 0.6],
  [0, 0, 1.02, 0.95, 0.5],
  [0.7, 0.1, 0.3, 0.8, 0.55],
  [0, 0, 1.02, 0.95, 0.5],
  [0, 0, 1.02, 0.95, 0.5],
  [0.68, 0, 0.3, 0.8, 0.55],
  [0, 0, 1.02, 0.95, 0.5],
  [0, 0, 1.02, 0.95, 0.5],
  [-0.7, 0, 0.3, 0.85, 0.55],
  [0, 0, 1.02, 0.95, 0.5],
  [0, 0, 1.02, 0.95, 0.5],
  [0, 0, 0.3, 0.45, 1],
];
const PHONE = WIDE.map(([, y, , , level], i) =>
  i === 0 ? [0.2, -0.13, 0.6, 0.5, 0.9] : i === 14 ? [0, 0, 0.7, 0.3, 1] : i === 2 ? [0, 0, 1, 0.66, 0.4] : [0, y, 1.05, 0.95, level * 0.8],
);

/** A strip of paint whose spine is rewritten every frame. */
class Stroke {
  mesh: THREE.Mesh;
  private pos: THREE.BufferAttribute;
  private ink: THREE.BufferAttribute;
  constructor(
    public n: number,
    material: THREE.Material,
  ) {
    const g = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(n * 6), 3).setUsage(THREE.DynamicDrawUsage);
    this.ink = new THREE.BufferAttribute(new Float32Array(n * 6), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("position", this.pos);
    g.setAttribute("aInk", this.ink);
    const index: number[] = [];
    for (let i = 0; i < n - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(index);
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.frustumCulled = false;
  }
  private pts = new Float32Array(0);
  private info = new Float32Array(0);
  /** `at` puts a point of the spine into `out`, and into `ink`: 0..1 head to tail, half width, length along. */
  write(at: (i: number, out: THREE.Vector3, ink: Ink) => void) {
    const n = this.n;
    if (!this.pts.length) {
      this.pts = new Float32Array(n * 3);
      this.info = new Float32Array(n * 3);
    }
    const { pts, info } = this;
    for (let i = 0; i < n; i++) {
      at(i, P, INK);
      pts[i * 3] = P.x;
      pts[i * 3 + 1] = P.y;
      pts[i * 3 + 2] = P.z;
      info[i * 3] = INK.u;
      info[i * 3 + 1] = INK.w;
      info[i * 3 + 2] = INK.s;
    }
    const pos = this.pos.array as Float32Array;
    const ink = this.ink.array as Float32Array;
    let ox = 0;
    let oy = 1;
    let oz = 0;
    for (let i = 0; i < n; i++) {
      const a = Math.max(i - 1, 0) * 3;
      const b = Math.min(i + 1, n - 1) * 3;
      const x = pts[i * 3];
      const y = pts[i * 3 + 1];
      const z = pts[i * 3 + 2];
      // across the stroke, facing the eye
      const tx = pts[a] - pts[b];
      const ty = pts[a + 1] - pts[b + 1];
      const tz = pts[a + 2] - pts[b + 2];
      const ex = -x;
      const ey = -y;
      const ez = 6 - z;
      let cx = ty * ez - tz * ey;
      let cy = tz * ex - tx * ez;
      let cz = tx * ey - ty * ex;
      const l = Math.sqrt(cx * cx + cy * cy + cz * cz);
      if (l < 1e-4) {
        cx = ox;
        cy = oy;
        cz = oz;
      } else {
        cx /= l;
        cy /= l;
        cz /= l;
      }
      ox = cx;
      oy = cy;
      oz = cz;
      const w = info[i * 3 + 1];
      for (let k = 0; k < 2; k++) {
        const side = k ? 1 : -1;
        const o = (i * 2 + k) * 3;
        pos[o] = x + cx * w * side;
        pos[o + 1] = y + cy * w * side;
        pos[o + 2] = z + cz * w * side;
        ink[o] = info[i * 3];
        ink[o + 1] = side;
        ink[o + 2] = info[i * 3 + 2];
      }
    }
    this.pos.needsUpdate = this.ink.needsUpdate = true;
  }
}
type Ink = { u: number; w: number; s: number };
// used over and over, so that drawing fire leaves nothing behind to clean up
const P = new THREE.Vector3();
const INK: Ink = { u: 0, w: 0, s: 0 };
const ink = (o: Ink, u: number, w: number, s: number) => {
  o.u = u;
  o.w = w;
  o.s = s;
};

/**
 * Hand-painted anime fire that coils around the katana. The finger leaves burning slashes, and
 * every tap changes the element: fire, water, thunder, blossom.
 */
export default function FireSlash() {
  const hands = useHands();
  const wide = useThree((s) => s.size.width / s.size.height > 1.1);
  const count = wide ? 3 : 2;
  const gl = useMemo(() => {
    const noise = cloudTexture();
    const shared = {
      uNoise: { value: noise },
      uTime: { value: 0 },
      uLevel: { value: 0 },
      uScroll: { value: 0 },
    };
    const palettes = PAIRS[0].map((e) => ({
      uTone: { value: e.tone.map((c) => new THREE.Vector3(...c)) },
      uKind: { value: new THREE.Vector3(...e.kind) },
    }));
    const paint = (i: number) =>
      new THREE.ShaderMaterial({
        vertexShader: strokeVertex,
        fragmentShader: strokeFragment,
        transparent: true,
        side: THREE.DoubleSide,
        uniforms: { ...shared, ...palettes[i % 2], uFade: { value: 0 }, uGrow: { value: 1 } },
      });
    const coils = [0, 1, 2].map((i) => new Stroke(72, paint(i)));
    const finger = new Stroke(40, paint(1));
    const arcs = [0, 1, 2, 3].map((i) => new Stroke(56, paint(i)));
    const sparks = new THREE.BufferGeometry();
    const seeds = new Float32Array(90 * 4).map(() => Math.random());
    sparks.setAttribute("position", new THREE.BufferAttribute(new Float32Array(90 * 3), 3));
    sparks.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4));
    const ember = new THREE.ShaderMaterial({
      vertexShader: emberVertex,
      fragmentShader: emberFragment,
      uniforms: { ...shared, ...palettes[0], uTone2: palettes[1].uTone, uHalf: { value: new THREE.Vector2() }, uPx: { value: 900 } },
    });
    return { noise, shared, palettes, coils, finger, arcs, sparks, ember };
  }, []);
  useEffect(
    () => () => {
      gl.noise.dispose();
      for (const s of [...gl.coils, ...gl.arcs, gl.finger]) {
        s.mesh.geometry.dispose();
        (s.mesh.material as THREE.Material).dispose();
      }
      gl.sparks.dispose();
      gl.ember.dispose();
    },
    [gl],
  );

  const sim = useRef({
    tracker: new SectionTracker(),
    look: [] as number[],
    kind: 0,
    run: 4,
    trail: [] as { x: number; y: number; age: number; s: number; w: number }[],
    px: 0,
    py: 0,
    length: 0,
    arcs: [0, 1, 2, 3].map(() => ({ x: 0, y: 0, z: -1.4, size: 1, from: 0, age: 9, way: 1, flat: 0.5 })),
    nextArc: 0,
    burst: 0,
    cut: false,
    struck: 0,
    orb: { y: 0, r: 0, age: Infinity },
  });

  useFrame((state, delta) => {
    const S = sim.current;
    const h = hands.current;
    const s = sceneState;
    const u = gl.shared;
    const dt = Math.min(delta, 0.04);
    const t = (u.uTime.value += dt);
    const aspect = state.size.width / state.size.height;
    const Z = -0.6;
    const halfH = (6 - Z) * TAN;
    const halfW = halfH * aspect;
    const at = S.tracker.update(delta);
    const [lx, ly, lw, lh, level] = blendLooks(wide ? WIDE : PHONE, at, S.look);
    let cx = lx * halfW;
    let cy = ly * halfH;
    let rw = lw * halfW;
    let rh = lh * halfH;

    // at the end of the page the fire circles the contact button
    const last = smoothstep(13.2, 14, at);
    if (last > 0) {
      if (++S.orb.age > 15) {
        const box = document.querySelector("#contact .btn-orb")?.getBoundingClientRect();
        if (box) S.orb = { y: box.top + box.height / 2 + window.scrollY, r: box.height / 2, age: 0 };
      }
      const px = (halfH * 2) / window.innerHeight;
      if (S.orb.r) {
        cx *= 1 - last;
        cy += (halfH - (S.orb.y - s.y) * px - cy) * last;
        rw += (S.orb.r * px * 1.7 - rw) * last;
        rh += (S.orb.r * px * 1.6 - rh) * last;
      }
    }

    const arc = (x: number, y: number, size: number, from: number, way: number, flat: number, z = -1.4) => {
      S.arcs[S.nextArc] = { x, y, z, size, from, age: 0, way, flat };
      S.nextArc = (S.nextArc + 1) % S.arcs.length;
      S.burst = 1;
    };

    // ---------- hands
    const px = state.pointer.x * halfW;
    const py = state.pointer.y * halfH;
    const step = Math.hypot(px - S.px, py - S.py);
    if (step > halfH * 0.9) S.trail.length = 0; // a new touch, not a stroke
    else if (step > 0.015 && h.active > 0) {
      S.length += step;
      S.trail.unshift({ x: px, y: py, age: 0, s: S.length, w: clamp((step / dt) * 0.055, 0.1, wide ? 0.6 : 0.42) });
      if (S.trail.length > gl.finger.n) S.trail.pop();
    }
    S.px = px;
    S.py = py;
    h.dx = h.dy = 0;
    h.active = Math.max(0, h.active - dt);
    if (h.tap) {
      const x = ((h.tap.x / window.innerWidth) * 2 - 1) * halfW * 1.12;
      const y = (1 - (h.tap.y / window.innerHeight) * 2) * halfH * 1.12;
      h.tap = null;
      strike();
      S.kind = (S.kind + 1) % PAIRS.length;
      const a = Math.random() * 6.28;
      arc(x, y, wide ? 1.7 : 1.05, a, 1, 0.55);
      arc(x, y, wide ? 1.15 : 0.7, a + 2.6, -1, 0.8);
    }
    // now and then the sword strikes by itself: the fire flares up with it
    if (S.struck !== flame.struck) {
      S.struck = flame.struck;
      S.burst = 0.7;
    }
    const cut = at > 0.06;
    if (cut && !S.cut && !s.sub) arc(0, 0, halfW * 0.95, 2.5, -1, wide ? 0.34 : 0.7, -0.2);
    S.cut = cut;

    // ---------- the element, changing colour like wet paint
    PAIRS[S.kind].forEach((e, n) => {
      const p = gl.palettes[n];
      e.tone.forEach((c, i) => {
        const v = p.uTone.value[i];
        v.set(damp(v.x, c[0], 7, dt), damp(v.y, c[1], 7, dt), damp(v.z, c[2], 7, dt));
      });
      const k = p.uKind.value;
      k.set(damp(k.x, e.kind[0], 7, dt), damp(k.y, e.kind[1], 7, dt), damp(k.z, e.kind[2], 7, dt));
    });

    // ---------- fire around the blade, or around the page further down
    S.run += dt * (2.1 + Math.min(Math.abs(s.vel) / 700, 2.4));
    const around = 1 - smoothstep(0.05, 0.75, at);
    const blade = halfH * (wide ? 0.86 : 0.34);
    const lean = degToRad(50);
    const thick = wide ? 0.27 : 0.18;
    for (let i = 0; i < count; i++) {
      const stroke = gl.coils[i];
      const own = 0.86 + i * 0.16;
      stroke.write((j, p, o) => {
        const u01 = j / (stroke.n - 1);
        const a = S.run * (1 - i * 0.07) + i * 2.4 - u01 * (4.6 + around * 1.2);
        // coil: up the blade and back down again
        const along = -Math.cos(a / 3 + i * 1.9) * blade;
        const r = (wide ? 0.86 : 0.5) * (0.85 + 0.25 * Math.sin(a * 0.7 + i));
        const side = Math.cos(a) * r;
        const hx = cx + Math.cos(lean) * along - Math.sin(lean) * side;
        const hy = cy + Math.sin(lean) * along + Math.cos(lean) * side;
        const hz = Math.sin(a) * r * 1.5; // swings out towards us, then round the back
        // loop
        const b = a * 0.62;
        const ox = cx + Math.cos(b) * rw * own + Math.sin(a * 1.7 + i) * 0.16;
        const oy = cy + Math.sin(b) * rh * own + Math.cos(a * 1.3 + i * 2) * 0.2;
        // one loop always stays in front of the next, so they never cut through each other
        const oz = -1 - i * 0.5 + Math.sin(b + t * 0.25) * (wide ? 2.4 : 1.5);
        p.set(lerp(ox, hx, around), lerp(oy, hy, around), lerp(oz, hz, around));
        ink(o, u01, thick * (1 - i * 0.16), a * (wide ? 1.0 : 0.7));
      });
    }

    // ---------- the finger's slash
    for (const q of S.trail) q.age += dt * 1.9;
    while (S.trail.length && S.trail[S.trail.length - 1].age > 1) S.trail.pop();
    gl.finger.mesh.visible = S.trail.length > 3;
    if (gl.finger.mesh.visible) {
      const n = S.trail.length;
      gl.finger.write((j, p, o) => {
        const f = (j / (gl.finger.n - 1)) * (n - 1);
        const a = S.trail[Math.floor(f)];
        const b = S.trail[Math.min(Math.floor(f) + 1, n - 1)];
        const m = f - Math.floor(f);
        p.set(lerp(a.x, b.x, m), lerp(a.y, b.y, m), Z + 1.1);
        p.x *= 5.5 / 6.6;
        p.y *= 5.5 / 6.6;
        const own = j / (gl.finger.n - 1);
        // the front stays pointed while the slash burns out
        ink(o, Math.max(own, lerp(a.age, b.age, m)), lerp(a.w, b.w, m) * smoothstep(0, 0.2, own), lerp(a.s, b.s, m));
      });
    }

    // ---------- crescents
    S.arcs.forEach((a, i) => {
      const stroke = gl.arcs[i];
      a.age += dt;
      const life = a.age / 0.95;
      stroke.mesh.visible = life < 1;
      if (life >= 1) return;
      const open = 1 - Math.pow(1 - Math.min(life * 1.9, 1), 3);
      const r = a.size * (0.65 + 0.5 * (1 - Math.pow(1 - life, 3)));
      stroke.write((j, p, o) => {
        const u01 = j / (stroke.n - 1);
        const ang = a.from + a.way * (open * 5 - u01 * 4.4 * open);
        const x = Math.cos(ang) * r;
        const y = Math.sin(ang) * r * a.flat;
        p.set(a.x + x * 0.86 - y * 0.5, a.y + x * 0.5 + y * 0.86, a.z + Math.sin(ang) * r * 0.35);
        ink(o, u01, Math.min(a.size * 0.34, 0.6) * smoothstep(0, 0.6, open), -a.way * ang * a.size + i);
      });
      const m = (stroke.mesh.material as THREE.ShaderMaterial).uniforms;
      m.uFade.value = smoothstep(0.45, 1, life);
      m.uGrow.value = 1.05;
    });

    // ---------- its light on the castle
    S.burst = damp(S.burst, 0, 2.4, dt);
    flame.at.set(damp(flame.at.x, cx, 4, dt), damp(flame.at.y, cy, 4, dt), Z);
    const [one, two] = gl.palettes;
    flame.tone.lerpVectors(one.uTone.value[1], one.uTone.value[2], 0.75);
    flame.tone2.lerpVectors(two.uTone.value[1], two.uTone.value[2], 0.75);
    flame.power = u.uLevel.value * (0.55 + 0.08 * Math.sin(t * 9) + 0.05 * Math.sin(t * 23) + S.burst * 1.6);
    u.uScroll.value = damp(u.uScroll.value, s.h * 0.12, 5, dt);
    (gl.ember.uniforms.uHalf.value as THREE.Vector2).set(halfW * 1.5, halfH * 1.4);
    gl.ember.uniforms.uPx.value = state.size.height * s.px * 2.7;
    const bright = level * (1 - s.workVis * 0.35) * (s.sub ? 0.7 : 1);
    u.uLevel.value = damp(u.uLevel.value, appState.ready ? bright : 0, 3, dt);
  });

  return (
    <>
      <points geometry={gl.sparks} material={gl.ember} frustumCulled={false} />
      {gl.coils.slice(0, count).map((c, i) => (
        <primitive key={`c${i}`} object={c.mesh} renderOrder={1} />
      ))}
      {gl.arcs.map((c, i) => (
        <primitive key={`a${i}`} object={c.mesh} renderOrder={2} />
      ))}
      <primitive object={gl.finger.mesh} renderOrder={3} />
    </>
  );
}
