"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { appState } from "@/lib/state";
import { sceneState } from "./sceneState";
import { blendLooks, SectionTracker } from "./sections";
import { useHands } from "./hands";
import { cloudTexture } from "./noise";
import { flame } from "./flame";
import { castleFragment, castleVertex, deepFragment, deepVertex, RINGS, STEP } from "./castleShaders";

const { damp, clamp, degToRad } = THREE.MathUtils;

// Each section: where the far end sits on the screen (x, y), roll, speed, brightness,
// how quickly the light falls off around it, light outside it
const WIDE = [
  [0.46, 0.04, 0, 1.7, 1.2, 1.2, 0.2],
  [0, 0, 0.5, 2.6, 0.7, 0.4, 0.35],
  [0, 0, 1.1, 2, 0.55, 0.5, 0.4],
  [-0.4, 0.1, 1.6, 1, 0.42, 0.5, 0.5],
  [0.55, 0.2, 1.9, 0.9, 0.5, 0.8, 0.35],
  [0, 0, 2.4, 0.9, 0.42, 0.4, 0.5],
  [0, 0, 2.8, 0.9, 0.38, 0.4, 0.5],
  [0.55, 0, 3.1, 0.9, 0.5, 0.8, 0.35],
  [-0.5, 0, 3.5, 0.9, 0.38, 0.5, 0.45],
  [0, 0, 3.9, 0.9, 0.38, 0.4, 0.5],
  [-0.55, 0, 4.3, 0.9, 0.42, 0.7, 0.4],
  [0, 0, 4.7, 0.9, 0.36, 0.4, 0.5],
  [0, 0, 5.1, 0.9, 0.36, 0.4, 0.5],
  [0, -0.35, 6.28, 1.2, 0.75, 1.2, 0.2],
];
const PHONE = WIDE.map(([, y, roll, speed, level, , floor], i) =>
  i === 0 ? [0.1, -0.04, 0, 1.7, 1.2, 2, 0.25] : i === 13 ? [0, -0.25, roll, speed, level, 2.2, 0.2] : [0, y, roll, speed, level * 0.85, 0.6, floor],
);

/* ------------------------------------------------------------------ *
 *  The pieces, all made of boxes                                      *
 * ------------------------------------------------------------------ */

const WOOD = 0;
const PAPER = 1;
const TILE = 2;
const LAMP = 3;
const RED = 4;
const MAT = 5;

type V3 = [number, number, number];

class Kit {
  pos: number[] = [];
  nor: number[] = [];
  face: number[] = [];
  mat: number[] = [];
  inner: number[] = [];
  half: number[] = [];
  index: number[] = [];
  lamps: V3[] = [];
  /** Leave out the faces turned away from the shaft, and the ends of long thin pieces. */
  lean = false;
  /** `top` narrows the upper end (roofs), `tilt` leans the box backwards. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, mat: number, top: [number, number] = [1, 1], tilt = 0) {
    const mid = new THREE.Vector3(x, y, z);
    const corner = (i: number, j: number, k: number) => {
      const sx = j > 0 ? top[0] : 1;
      const sz = j > 0 ? top[1] : 1;
      const v = new THREE.Vector3((i * w * sx) / 2, (j * h) / 2, (k * d * sz) / 2);
      if (tilt) v.applyAxisAngle(new THREE.Vector3(1, 0, 0), tilt);
      return v.add(mid);
    };
    const quad = (...v: THREE.Vector3[]) => {
      const n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize();
      if (this.lean && (n.z < -0.9 || (Math.abs(n.x) > 0.9 && w > 20 * h) || (Math.abs(n.y) > 0.9 && h > 0.9))) return;
      const su = v[0].distanceTo(v[1]);
      const sv = v[1].distanceTo(v[2]);
      const at = this.mat.length;
      const uv = [0, 0, su, 0, su, sv, 0, sv];
      v.forEach((p, i) => {
        this.pos.push(p.x, p.y, p.z);
        this.nor.push(n.x, n.y, n.z);
        this.face.push(uv[i * 2], uv[i * 2 + 1], su, sv);
        this.mat.push(mat);
        this.inner.push(p.x - x, p.y - y, p.z - z);
        this.half.push(w / 2, h / 2, d / 2);
      });
      this.index.push(at, at + 1, at + 2, at, at + 2, at + 3);
    };
    const c = corner;
    quad(c(-1, -1, 1), c(1, -1, 1), c(1, 1, 1), c(-1, 1, 1));
    quad(c(1, -1, -1), c(-1, -1, -1), c(-1, 1, -1), c(1, 1, -1));
    quad(c(1, -1, 1), c(1, -1, -1), c(1, 1, -1), c(1, 1, 1));
    quad(c(-1, -1, -1), c(-1, -1, 1), c(-1, 1, 1), c(-1, 1, -1));
    quad(c(-1, 1, 1), c(1, 1, 1), c(1, 1, -1), c(-1, 1, -1));
    quad(c(-1, -1, -1), c(1, -1, -1), c(1, -1, 1), c(-1, -1, 1));
    return this;
  }
  lamp(x: number, y: number, z: number, w = 0.09, h = 0.14) {
    this.lamps.push([x, y, z]);
    return this.box(x, y, z, w, h, w, LAMP);
  }
  /** A tiled roof in two slopes, the lower one flatter, so the eaves seem to sweep up. */
  roof(y: number, w: number, d: number, h: number) {
    this.box(0, y, 0, w, 0.035, d, WOOD);
    this.box(0, y + 0.018 + h * 0.18, 0, w * 0.99, h * 0.36, d * 0.99, TILE, [0.8, 0.76]);
    this.box(0, y + 0.018 + h * 0.66, 0, w * 0.79, h * 0.6, d * 0.75, TILE, [0.72, 0.3]);
    return this.box(0, y + h + 0.02, 0, w * 0.62, 0.05, 0.08, WOOD);
  }
}

// `fine` adds the rails, posts and beams that only show from close by

function room(fine: boolean) {
  const k = new Kit();
  k.box(0, -0.45, 0, 1.04, 0.06, 1.04, WOOD);
  k.box(0, -0.12, -0.03, 0.8, 0.6, 0.74, PAPER);
  k.roof(0.22, 1.2, 1.2, 0.24);
  k.lamp(-0.32, 0.07, 0.48).lamp(0.32, 0.07, 0.48);
  k.lamps.push([0, -0.2, 0.62]);
  if (!fine) return k;
  for (const x of [-0.45, 0.45]) for (const z of [-0.45, 0.42]) k.box(x, -0.11, z, 0.045, 0.62, 0.045, WOOD);
  k.box(0, 0.165, 0.42, 0.98, 0.05, 0.05, WOOD).box(0, 0.165, -0.45, 0.98, 0.05, 0.05, WOOD);
  k.box(0.45, 0.165, 0, 0.05, 0.05, 0.86, WOOD).box(-0.45, 0.165, 0, 0.05, 0.05, 0.86, WOOD);
  k.box(0, -0.26, 0.5, 1, 0.024, 0.024, RED).box(0, -0.33, 0.5, 1, 0.014, 0.014, RED);
  for (let i = 0; i <= 4; i++) k.box(-0.48 + i * 0.24, -0.34, 0.5, 0.022, 0.18, 0.022, RED);
  return k;
}

/** Two storeys, the upper one smaller. */
function tower(fine: boolean) {
  const k = new Kit();
  k.box(0, -0.47, 0, 1.04, 0.05, 1.04, WOOD);
  k.box(0, -0.27, 0, 0.84, 0.36, 0.78, PAPER);
  k.roof(-0.07, 1.22, 1.16, 0.12);
  k.box(0, 0.16, 0, 0.6, 0.28, 0.56, PAPER);
  k.roof(0.31, 0.98, 0.94, 0.22);
  k.lamp(0.46, -0.2, 0.48).lamp(-0.46, -0.2, 0.48);
  k.lamps.push([0, 0.1, 0.5]);
  if (!fine) return k;
  for (const x of [-0.46, 0.46]) for (const z of [-0.43, 0.43]) k.box(x, -0.27, z, 0.045, 0.36, 0.045, WOOD);
  for (const x of [-0.32, 0.32]) for (const z of [-0.3, 0.3]) k.box(x, 0.16, z, 0.035, 0.28, 0.035, WOOD);
  k.box(0, 0.08, 0.42, 0.8, 0.02, 0.02, RED);
  for (let i = 0; i <= 3; i++) k.box(-0.39 + i * 0.26, 0.05, 0.42, 0.018, 0.09, 0.018, RED);
  return k;
}

/** An open mat floor with screens, posts and beams but no roof, so it can be looked into from above. */
function hall(fine: boolean) {
  const k = new Kit();
  k.box(0, -0.43, 0, 1.12, 0.09, 1.12, WOOD);
  k.box(0, -0.375, 0, 1, 0.02, 1, MAT);
  k.box(0, -0.12, -0.46, 0.94, 0.5, 0.05, PAPER).box(-0.46, -0.12, 0, 0.05, 0.5, 0.94, PAPER);
  k.lamp(0.34, -0.29, -0.3, 0.1, 0.16).lamp(-0.3, -0.29, 0.3, 0.1, 0.16);
  k.lamps.push([0, 0, 0]);
  for (const z of [-0.5, 0, 0.5]) k.box(0, 0.17, z, 1.12, 0.06, 0.05, WOOD);
  for (const x of [-0.5, 0.5]) k.box(x, 0.17, 0, 0.05, 0.06, 1.05, WOOD);
  if (!fine) return k;
  for (const x of [-0.5, 0.5]) for (const z of [-0.5, 0, 0.5]) k.box(x, -0.08, z, 0.05, 0.6, 0.05, WOOD);
  k.box(0.5, -0.24, 0, 0.022, 0.022, 1.02, RED).box(0, -0.24, 0.5, 1.02, 0.022, 0.022, RED);
  return k;
}

/** Three floors of paper rooms behind balconies. Side by side they make walls without an end. */
function floors(fine: boolean) {
  const k = new Kit();
  k.lean = true;
  for (let i = 0; i < 3; i++) {
    const y = -0.5 + i / 3;
    k.box(0, y + 0.018, 0, 1, 0.036, 1, WOOD);
    k.box(0, y + 0.18, 0, 1, 0.29, 0.6, PAPER);
    k.lamp([-0.25, 0.25, 0][i], y + 0.25, 0.4, 0.06, 0.09);
    if (!fine) continue;
    k.box(0, y + 0.1, 0.47, 1, 0.014, 0.018, RED);
    for (let j = 0; j < 4; j++) k.box(-0.375 + j * 0.25, y + 0.068, 0.47, 0.012, 0.066, 0.012, RED);
    k.box(0, y + 0.315, 0.44, 1, 0.036, 0.04, WOOD);
  }
  k.box(-0.5, 0, 0.42, 0.05, 1, 0.05, WOOD);
  return k;
}

function stairs() {
  const k = new Kit();
  const n = 11;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    k.box(0, -0.47 + t * 0.94, 0.47 - t * 0.94, 0.52, 0.03, 0.12, WOOD);
    if (i % 5 === 0) for (const x of [-0.27, 0.27]) k.box(x, -0.36 + t * 0.94, 0.47 - t * 0.94, 0.03, 0.26, 0.03, RED);
  }
  for (const x of [-0.27, 0.27]) k.box(x, 0.12, 0, 0.032, 0.032, 1.38, RED, [1, 1], Math.PI / 4).box(x, -0.03, 0, 0.04, 0.09, 1.38, WOOD, [1, 1], Math.PI / 4);
  k.lamp(-0.27, -0.18, 0.47, 0.07, 0.1).lamp(0.27, 0.74, -0.47, 0.07, 0.1);
  k.lamps.push([0, 0.35, 0]);
  return k;
}

/** A walkway from one side of the shaft to the other. */
function bridge() {
  const k = new Kit();
  k.box(0, -0.2, 0, 3.6, 0.06, 0.46, WOOD).box(0, -0.25, 0, 3.6, 0.05, 0.1, WOOD);
  for (const z of [-0.22, 0.22]) {
    k.box(0, 0.05, z, 3.6, 0.035, 0.035, RED).box(0, -0.06, z, 3.6, 0.018, 0.018, RED);
    for (let i = 0; i <= 8; i++) k.box(-1.72 + i * 0.43, -0.05, z, 0.036, 0.26, 0.036, RED);
  }
  k.lamp(-0.86, 0.17, 0.22, 0.1, 0.15).lamp(0.86, 0.17, 0.22, 0.1, 0.15).lamp(0, 0.17, -0.22, 0.1, 0.15);
  return k;
}

const hash = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
};
const smooth = (v: number) => {
  const x = clamp(v, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
};

/** Loose things that tumble past us. */
function lantern() {
  const k = new Kit();
  k.box(0, 0, 0, 0.62, 0.8, 0.62, LAMP).box(0, 0.43, 0, 0.44, 0.07, 0.44, WOOD).box(0, -0.43, 0, 0.44, 0.07, 0.44, WOOD);
  k.box(0, 0.56, 0, 0.04, 0.2, 0.04, RED).box(0, -0.62, 0, 0.09, 0.32, 0.09, RED);
  k.lamps.push([0, 0, 0], [0, 0.3, 0], [0, -0.3, 0]);
  return k;
}
function door() {
  const k = new Kit();
  k.box(0, 0, 0, 0.72, 1.2, 0.03, PAPER);
  for (const x of [-0.37, 0.37]) k.box(x, 0, 0, 0.05, 1.26, 0.06, WOOD);
  for (const y of [-0.61, 0.61]) k.box(0, y, 0, 0.74, 0.05, 0.06, WOOD);
  k.lamps.push([0, 0, 0.5], [0, 0, -0.5], [0, 0.5, 0.3]);
  return k;
}

type Piece = { x: number; y: number; ring: number; q: THREE.Quaternion; seed: number; size: number; tint: number };
const KINDS = 8;

/** The colours of the lamps. Every stretch of wall has its own. */
const TINTS: V3[] = [
  [1, 0.36, 0.055], // gold
  [1, 0.07, 0.045], // red
  [0.5, 0.11, 1], // violet
  [0.03, 0.62, 0.72], // teal
  [0.07, 0.24, 1], // blue
];
const MIX = [0, 4, 0, 1, 0, 2, 0, 3, 4, 0, 2];

/**
 * A square shaft without an end. Its four walls are floors of rooms, each stretch with its own idea
 * of up; houses, mat rooms, stairs and bridges stick out of them. Phones get a narrower one.
 */
function layout(wide: boolean) {
  let state = 11;
  const rnd = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const pick = () => Math.floor(rnd() * 4096) / 4096; // the shader needs exact steps
  const sets: Piece[][][] = Array.from({ length: KINDS }, () => Array.from({ length: RINGS }, () => []));
  const basis = new THREE.Matrix4();
  const facing = (u: THREE.Vector3, f: THREE.Vector3) => {
    basis.makeBasis(new THREE.Vector3().crossVectors(u, f), u, f);
    return new THREE.Quaternion().setFromRotationMatrix(basis);
  };
  const near = new THREE.Vector3(0, 0, 1);
  const side = wide ? 3 : 2;
  const half = (side * STEP) / 2;
  let hue = 0;
  for (let w = 0; w < 4; w++) {
    const way = new THREE.Vector3(Math.round(Math.cos((w * Math.PI) / 2)), Math.round(Math.sin((w * Math.PI) / 2)), 0);
    const inward = way.clone().negate();
    const along = new THREE.Vector3(-way.y, way.x, 0);
    const put = (kind: number, ring: number, out: number, across: number, q: THREE.Quaternion, size: number, tint: number) =>
      sets[kind][ring].push({ x: way.x * out + along.x * across, y: way.y * out + along.y * across, ring, q, seed: pick(), size, tint });
    for (let from = 0; from < RINGS; ) {
      const to = Math.min(from + 2 + Math.floor(rnd() * 4), RINGS);
      const r = rnd();
      const up = r < 0.36 ? near : r < 0.46 ? near.clone().negate() : along.clone().multiplyScalar(r < 0.73 ? 1 : -1);
      const tint = MIX[hue++ % MIX.length];
      const other = () => (rnd() < 0.72 ? tint : Math.floor(rnd() * TINTS.length));
      for (let ring = from; ring < to; ring++) {
        for (let j = 0; j < side; j++) {
          const across = (j - (side - 1) / 2) * STEP;
          const c = rnd();
          if (c < 0.8) put(0, ring, half + STEP / 2, across, facing(up, inward), 1, other());
          else if (c < 0.93) put(3, ring, half + 0.5, across, facing(rnd() < 0.65 ? near : up, inward), 0.95, other());
          // a house standing on the wall
          if (c < 0.8 && rnd() < 0.15) {
            const size = (wide ? 0.6 : 0.44) + rnd() * 0.16;
            put(rnd() < 0.6 ? 1 : 2, ring, half - size * STEP * 0.46, across, facing(inward, near), size, other());
          }
        }
        if (rnd() < 0.16) {
          const size = (wide ? 1.15 : 0.8) + rnd() * 0.5;
          const u = rnd() < 0.5 ? inward : along;
          put(4, ring, half - size * STEP * 0.36, (rnd() - 0.5) * half, facing(u, u === inward ? along : near), size, other());
        }
        if ((ring + w * 5) % 12 === 3) put(5, ring, half * (0.42 + rnd() * 0.4), 0, facing(way, near), wide ? 1 : 0.72, other());
      }
      from = to;
    }
  }
  for (let ring = 0; ring < RINGS; ring++)
    for (let n = 0; n < (wide ? 2 : 1); n++) {
      const angle = rnd() * 6.283;
      const out = wide ? 1.5 + rnd() * 1.5 : 0.95 + rnd() * 0.8;
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), rnd() * 6);
      const kind = rnd() < 0.62 ? 6 : 7;
      sets[kind][ring].push({ x: Math.cos(angle) * out, y: Math.sin(angle) * out, ring, q, seed: pick(), size: 0.09 + rnd() * 0.11, tint: MIX[Math.floor(rnd() * MIX.length)] });
    }
  return sets;
}

const AXIS = new THREE.Vector3();
const SPIN = new THREE.Quaternion();

/** Many copies of one kit. Which ones are drawn is chosen again as the castle moves past. */
class Crowd {
  geometry = new THREE.InstancedBufferGeometry();
  private parts: [THREE.InstancedBufferAttribute, (p: Piece) => number[]][];
  private pieces: Piece[] = [];
  private move: THREE.InstancedBufferAttribute;
  private turn: THREE.InstancedBufferAttribute;
  constructor(kit: Kit, max: number) {
    const g = this.geometry;
    g.setAttribute("position", new THREE.Float32BufferAttribute(kit.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(kit.nor, 3));
    g.setAttribute("aFace", new THREE.Float32BufferAttribute(kit.face, 4));
    g.setAttribute("aMat", new THREE.Float32BufferAttribute(kit.mat, 1));
    g.setAttribute("aIn", new THREE.Float32BufferAttribute(kit.inner, 3));
    g.setAttribute("aHalf", new THREE.Float32BufferAttribute(kit.half, 3));
    g.setIndex(kit.index);
    const add = (name: string, size: number, get: (p: Piece) => number[]) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(max, 1) * size), size).setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(name, a);
      return [a, get] as [THREE.InstancedBufferAttribute, (p: Piece) => number[]];
    };
    this.parts = [
      add("aAt", 4, (p) => [p.x, p.y, -p.ring * STEP, p.ring]),
      add("aRot", 4, (p) => [p.q.x, p.q.y, p.q.z, p.q.w]),
      add("aSeed", 2, (p) => [p.seed, p.size]),
      add("aTint", 3, (p) => TINTS[p.tint]),
    ];
    this.turn = this.parts[1][0];
    this.move = add("aMove", 4, () => [])[0];
    g.instanceCount = 0;
  }
  fill(pieces: Piece[]) {
    for (const [a, get] of this.parts) {
      pieces.forEach((p, i) => (a.array as Float32Array).set(get(p), i * a.itemSize));
      a.needsUpdate = true;
    }
    this.pieces = pieces;
    this.geometry.instanceCount = pieces.length;
  }
  /**
   * Every building waits, then glides to a new place and locks: out from the wall, along it, or a
   * quarter turn. `wave` is how deep a tap's shock has reached, `power` how strong it still is.
   */
  animate(time: number, travel: number, loose: number, pull: number, wave: number, power: number, tumble: boolean) {
    const span = RINGS * STEP;
    const to = this.move.array as Float32Array;
    this.pieces.forEach(({ ring, seed }, n) => {
      const d = (((6 + ring * STEP - travel) % span) + span) % span;
      if (tumble) {
        const blow = Math.exp(-(d - wave) * (d - wave) * 0.03) * power;
        AXIS.set(hash(seed * 3) - 0.5, hash(seed * 5) - 0.5, hash(seed * 7) - 0.5).normalize();
        SPIN.setFromAxisAngle(AXIS, time * (0.5 + seed * 1.1) + blow * 3).multiply(this.pieces[n].q);
        SPIN.toArray(this.turn.array, n * 4);
        to[n * 4] = Math.sin(time * 0.6 + seed * 30) * 0.3 + blow * 0.8;
        to[n * 4 + 1] = Math.sin(time * 0.45 + seed * 50) * 0.8;
        to[n * 4 + 2] = to[n * 4 + 3] = 0;
        return;
      }
      const k = time * (0.15 + 0.15 * hash(seed * 9)) + seed * 17;
      const i = Math.floor(k);
      const f = smooth((k - i) * 3.6);
      const blend = (scale: number, shift: number) => {
        const a = hash(i * scale + seed * shift);
        return a + (hash((i + 1) * scale + seed * shift) - a) * f;
      };
      const hit = Math.exp(-(d - wave) * (d - wave) * 0.03) * power;
      const quarter = (j: number) => Math.floor(hash(j * 1.7 + seed * 53) * 3) - 1;
      const swing = clamp((Math.sin(time * (0.16 + 0.2 * hash(seed)) + seed * 40) * 0.5 + 0.5 - 0.62) / 0.28, 0, 1);
      to[n * 4] = 0.1 - blend(1, 31) * pull + hit * (0.9 + seed * 1.3);
      to[n * 4 + 1] = (blend(3, 11) - 0.5) * loose;
      to[n * 4 + 2] = loose === 0.5 ? ((quarter(i) + (quarter(i + 1) - quarter(i)) * f) * Math.PI) / 2 : 0;
      to[n * 4 + 3] = Math.max(swing * swing * (3 - 2 * swing), Math.min(hit * 2, 1));
    });
    this.move.needsUpdate = true;
    if (tumble) this.turn.needsUpdate = true;
  }
}

/**
 * An endless castle of paper rooms, with up in every direction. Buildings glide and lock into new
 * places, a tap sends a shock through the whole place, dragging twists it, and doors slide open
 * near the finger.
 */
export default function Castle() {
  const hands = useHands();
  const wide = useThree((s) => s.size.width / s.size.height > 1.1);
  const group = useRef<THREE.Group>(null);
  const gl = useMemo(() => {
    const sets = layout(wide);
    const noise = cloudTexture();
    const uniforms = {
      uTravel: { value: 0 },
      uTwist: { value: 0 },
      uBend: { value: new THREE.Vector2() },
      uTurn: { value: new Array<number>(RINGS).fill(0) },
      uFog: { value: wide ? 0.0011 : 0.002 },
      uTouch: { value: new THREE.Vector3() },
      uEye: { value: new THREE.Vector3(0, 0, 6) },
      uFire: { value: new THREE.Vector4() },
      uFireTone: { value: flame.tone },
      uFireTone2: { value: flame.tone2 },
      uTime: { value: 0 },
      uLevel: { value: 0 },
      uFlash: { value: 0 },
      uFocus: { value: new THREE.Vector4(0, 0, 1, 1) },
      uRes: { value: new THREE.Vector2(1, 1) },
      uNoise: { value: noise },
    };
    const kinds = [floors, room, tower, hall, stairs, bridge, lantern, door].map((make, i) => {
      const near = make(true);
      const max = sets[i].reduce((n, r) => n + r.length, 0);
      return {
        rings: sets[i],
        tumble: i > 5,
        // how far it glides along the wall, and out of it
        loose: [0.1, 0.5, 0.5, 0.6, 0.5, 0.2, 0, 0][i],
        pull: [0.75, 0.3, 0.3, 1.7, 0.8, 0, 0, 0][i] * (wide ? 1 : 0.6),
        edge: (wide ? 19 : 12) * (i ? 1 : 0.72),
        near: new Crowd(near, max),
        far: new Crowd(i < 4 ? make(false) : near, max),
        material: new THREE.ShaderMaterial({
          vertexShader: castleVertex,
          fragmentShader: castleFragment,
          depthFunc: THREE.EqualDepth,
          uniforms: { ...uniforms, uLamp: { value: near.lamps.slice(0, 3).map((l) => new THREE.Vector3(...l)) } },
        }),
      };
    });
    return {
      kinds,
      uniforms,
      noise,
      // finds out what is in front, so that the costly paint is only spent on what is seen
      shape: new THREE.ShaderMaterial({ vertexShader: castleVertex, fragmentShader: "void main() { gl_FragColor = vec4(0.0); }", uniforms, colorWrite: false }),
      deep: new THREE.ShaderMaterial({ vertexShader: deepVertex, fragmentShader: deepFragment, uniforms, depthWrite: false }),
    };
  }, [wide]);
  useEffect(
    () => () => {
      for (const k of gl.kinds) {
        k.near.geometry.dispose();
        k.far.geometry.dispose();
        k.material.dispose();
      }
      gl.noise.dispose();
      gl.deep.dispose();
      gl.shape.dispose();
    },
    [gl],
  );

  const sim = useRef({
    tracker: new SectionTracker(),
    look: [] as number[],
    calm: false,
    travel: 0,
    rush: 0,
    lastY: 0,
    twist: 0,
    twistV: 0,
    roll: 0,
    sx: 0,
    sy: 0,
    turn: new Float32Array(RINGS),
    speed: new Float32Array(RINGS),
    goal: new Float32Array(RINGS),
    wait: new Float32Array(RINGS).fill(-1),
    way: new Int8Array(RINGS).fill(1),
    next: 3,
    wave: 99,
    cut: false,
    drawn: null as null | { gl: object; step: number },
  });
  useEffect(() => {
    sim.current.calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  useFrame((state, delta) => {
    const S = sim.current;
    const h = hands.current;
    const s = sceneState;
    const u = gl.uniforms;
    const dt = Math.min(delta, 0.04);
    const span = RINGS * STEP;
    const at = S.tracker.update(delta);
    const [fx, fy, roll, speed, level, fall, floor] = blendLooks(wide ? WIDE : PHONE, at, S.look);
    const time = u.uTime.value;

    // ---------- the shock: rooms burst outwards, turn, and slam back, nearest first
    const strike = () => {
      const way = Math.random() < 0.5 ? 1 : -1;
      for (let r = 0; r < RINGS; r++) {
        const depth = (((6 + r * STEP - S.travel) % span) + span) % span;
        S.wait[r] = 0.05 + depth * 0.022;
        S.way[r] = Math.floor(r / 2) % 2 ? -way : way;
      }
      S.wave = 0;
      u.uFlash.value = 1;
      if (!S.calm) S.rush += 0.35;
    };
    if (h.tap) {
      h.tap = null;
      strike();
    }
    const cut = at > 0.06;
    if (cut && !S.cut && !s.sub) strike();
    S.cut = cut;
    S.wave += dt;

    // now and then one stretch of the castle turns by itself
    S.next -= dt;
    if (S.next < 0 && !S.calm) {
      S.next = 1.1 + Math.random() * 1.6;
      const r = Math.floor(Math.random() * RINGS);
      const way = Math.random() < 0.5 ? 1 : -1;
      for (let i = 0; i < 3; i++) {
        S.wait[(r + i) % RINGS] = i * 0.16;
        S.way[(r + i) % RINGS] = way;
      }
    }
    for (let r = 0; r < RINGS; r++) {
      if (S.wait[r] >= 0 && (S.wait[r] -= dt) < 0) {
        S.goal[r] += (S.way[r] * Math.PI) / 2;
        S.wait[r] = -1;
      }
      // heavy: slow to start, a small overshoot, then it locks
      const gap = S.goal[r] - S.turn[r];
      const push = clamp(gap * 24, -20, 20);
      S.speed[r] += (push - S.speed[r] * 7.4) * dt;
      S.turn[r] += S.speed[r] * dt;
      u.uTurn.value[r] = S.turn[r];
    }

    S.twistV += h.dx * 0.0011;
    h.dx = h.dy = 0;
    h.active = Math.max(0, h.active - dt);
    S.twistV = damp(S.twistV, 0, 4, dt);
    S.twist = clamp(S.twist + S.twistV * dt * 6, -0.16, 0.16);
    if (!h.down) S.twist = damp(S.twist, 0, 1.1, dt);
    u.uTwist.value = S.twist;

    // ---------- falling through it: the way ahead curves, and we lean into the curve
    const live = S.calm ? 0.15 : 1;
    const bx = (Math.sin(time * 0.21) + 0.6 * Math.sin(time * 0.37 + 1)) * 0.0042 * live;
    const by = (Math.cos(time * 0.17) + 0.6 * Math.sin(time * 0.29 + 2)) * 0.0034 * live;
    u.uBend.value.set(bx, by);
    S.rush = damp(S.rush, clamp(s.y - S.lastY, -300, 300) * 0.006, 5, dt);
    S.lastY = s.y;
    S.travel += speed * (1.55 + 0.75 * Math.sin(time * 0.42)) * live * dt + S.rush;
    u.uTravel.value = ((S.travel % span) + span) % span;
    u.uTime.value += dt * live;
    u.uFlash.value = damp(u.uFlash.value, 0, 3, dt);

    // draw only what can be seen, nearest first, with the fine detail only up close
    const step = Math.floor((S.travel / STEP) * 2);
    if (!S.drawn || S.drawn.gl !== gl || S.drawn.step !== step) {
      S.drawn = { gl, step };
      const order = Array.from({ length: RINGS }, (_, r) => ({ r, d: (((6 + r * STEP - S.travel) % span) + span) % span }));
      order.sort((a, b) => a.d - b.d);
      const last = Math.sqrt(2.3 / u.uFog.value); // beyond this everything is glow
      for (const k of gl.kinds) {
        k.near.fill(order.flatMap((o) => (o.d > (k.tumble ? 0.7 : 2.2) && o.d <= k.edge ? k.rings[o.r] : [])));
        k.far.fill(order.flatMap((o) => (o.d > k.edge && o.d < last ? k.rings[o.r] : [])));
      }
    }

    const power = S.wave < 3 ? Math.exp(-S.wave * 0.9) : 0;
    for (const k of gl.kinds)
      for (const crowd of [k.near, k.far]) crowd.animate(u.uTime.value, S.travel, k.loose, k.pull, S.wave * 30 - 2, power, k.tumble);

    const t = Math.tan(degToRad((state.camera as THREE.PerspectiveCamera).fov / 2));
    const aspect = state.size.width / state.size.height;
    S.roll = damp(S.roll, roll + Math.sin(time * 0.17) * 0.24 - bx * 42, 4, dt);
    const g = group.current;
    if (!g) return;
    g.rotation.set(Math.atan(fy * t), -Math.atan(fx * t * aspect), 0, "YXZ");
    g.rotateZ(S.roll + state.pointer.x * 0.07);
    // we really move sideways inside the shaft, so near things slide past far ones
    const room = wide ? 1.15 : 0.75;
    S.sx = damp(S.sx, (state.pointer.x * 0.75 + Math.sin(time * 0.36) * 0.6 * live) * room, 2.6, dt);
    S.sy = damp(S.sy, (state.pointer.y * 0.6 + Math.sin(time * 0.27 + 1) * 0.5 * live) * room, 2.6, dt);
    g.children[0].position.set(-S.sx, -S.sy, -6);
    g.updateMatrixWorld();
    // where the light at the far end really is on the screen
    const deep = 44;
    const end = new THREE.Vector3(bx * deep * deep, by * deep * deep, -deep).applyQuaternion(g.quaternion).add(g.position).project(state.camera);
    u.uFocus.value.set(end.x, end.y, fall, floor);
    state.gl.getDrawingBufferSize(u.uRes.value);
    u.uTouch.value.set(state.pointer.x, state.pointer.y, damp(u.uTouch.value.z, h.active > 0 ? 1 : 0, 5, dt));
    const inner = g.children[0];
    inner.worldToLocal(u.uEye.value.copy(state.camera.position));
    const fire = inner.worldToLocal(flame.at.clone());
    u.uFire.value.set(fire.x, fire.y, fire.z, flame.power);
    const bright = level * (1 - s.workVis * 0.3) * (s.sub ? 0.8 : 1);
    u.uLevel.value = damp(u.uLevel.value, appState.ready ? bright : 0, 3, dt);
  });

  return (
    <>
      <mesh position={[0, 0, -70]} material={gl.deep} frustumCulled={false} renderOrder={-10}>
        <planeGeometry args={[260, 130]} />
      </mesh>
      {/* buildings never cover the blade; only the lanterns and doors drifting by may */}
      <mesh renderOrder={-4} frustumCulled={false} onBeforeRender={(renderer) => renderer.clearDepth()}>
        <planeGeometry args={[0, 0]} />
        <meshBasicMaterial colorWrite={false} depthWrite={false} />
      </mesh>
      <group ref={group} position={[0, 0, 6]}>
        <group position={[0, 0, -6]}>
          {gl.kinds.map((k, i) => (
            <group key={i}>
              {[k.near, k.far].map((c, n) => (
                <mesh key={n} geometry={c.geometry} material={gl.shape} frustumCulled={false} renderOrder={k.tumble ? -3 : -8} />
              ))}
              <mesh geometry={k.near.geometry} material={k.material} frustumCulled={false} renderOrder={k.tumble ? -2 : -6} />
              <mesh geometry={k.far.geometry} material={k.material} frustumCulled={false} renderOrder={k.tumble ? -1 : -5} />
            </group>
          ))}
        </group>
      </group>
    </>
  );
}
