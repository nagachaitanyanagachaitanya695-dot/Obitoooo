"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { appState } from "@/lib/state";
import { sceneState } from "./sceneState";
import { blendLooks, SectionTracker } from "./sections";
import { useHands } from "./hands";
import { castleFragment, castleVertex, deepFragment, deepVertex, RINGS, STEP } from "./castleShaders";

const { damp, clamp, degToRad } = THREE.MathUtils;

// Each section: where the far end sits on the screen (x, y), roll, speed, brightness,
// how quickly the light falls off around it, light outside it
const WIDE = [
  [0.44, 0.04, 0, 0.9, 1.05, 1.7, 0.07],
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
  i === 0 ? [0, -0.04, 0, 0.9, 1.1, 2.6, 0.2] : i === 13 ? [0, -0.25, roll, speed, level, 2.2, 0.2] : [0, y, roll, speed, level * 0.85, 0.6, floor],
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

class Kit {
  pos: number[] = [];
  nor: number[] = [];
  face: number[] = [];
  mat: number[] = [];
  /** `top` narrows the upper end (roofs), `tilt` leans the box backwards. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, mat: number, top: [number, number] = [1, 1], tilt = 0) {
    const corner = (i: number, j: number, k: number) => {
      const sx = j > 0 ? top[0] : 1;
      const sz = j > 0 ? top[1] : 1;
      const v = new THREE.Vector3((i * w * sx) / 2, (j * h) / 2, (k * d * sz) / 2);
      if (tilt) v.applyAxisAngle(new THREE.Vector3(1, 0, 0), tilt);
      return v.add(new THREE.Vector3(x, y, z));
    };
    const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, e: THREE.Vector3) => {
      const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
      const su = a.distanceTo(b);
      const sv = b.distanceTo(c);
      const all: [THREE.Vector3, number, number][] = [
        [a, 0, 0], [b, su, 0], [c, su, sv], [a, 0, 0], [c, su, sv], [e, 0, sv],
      ];
      for (const [p, u, v] of all) {
        this.pos.push(p.x, p.y, p.z);
        this.nor.push(n.x, n.y, n.z);
        this.face.push(u, v, su, sv);
        this.mat.push(mat);
      }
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
}

function room() {
  const k = new Kit();
  k.box(0, -0.45, 0, 1, 0.07, 1, WOOD);
  k.box(0, -0.41, 0, 0.94, 0.012, 0.94, MAT);
  k.box(0, -0.12, -0.04, 0.8, 0.56, 0.7, PAPER);
  for (const x of [-0.43, 0.43]) for (const z of [-0.42, 0.4]) k.box(x, -0.12, z, 0.05, 0.6, 0.05, RED);
  k.box(0, 0.18, 0.4, 0.92, 0.05, 0.05, RED).box(0, 0.18, -0.42, 0.92, 0.05, 0.05, RED);
  k.box(0.43, 0.18, 0, 0.05, 0.05, 0.84, RED).box(-0.43, 0.18, 0, 0.05, 0.05, 0.84, RED);
  k.box(0, 0.23, 0, 1.14, 0.04, 1.14, WOOD);
  k.box(0, 0.35, 0, 1.12, 0.2, 1.12, TILE, [0.6, 0.45]);
  k.box(0, 0.47, 0, 0.72, 0.05, 0.1, WOOD);
  // a low rail along the front
  k.box(0, -0.26, 0.47, 0.94, 0.025, 0.025, RED);
  for (let i = 0; i <= 6; i++) k.box(-0.45 + i * 0.15, -0.34, 0.47, 0.018, 0.15, 0.018, RED);
  for (const x of [-0.3, 0.3]) k.box(x, 0.09, 0.49, 0.1, 0.15, 0.1, LAMP);
  return k;
}

/** Two storeys, the upper one smaller. */
function tower() {
  const k = new Kit();
  k.box(0, -0.46, 0, 1, 0.06, 1, WOOD);
  k.box(0, -0.27, 0, 0.86, 0.32, 0.8, PAPER);
  for (const x of [-0.45, 0.45]) for (const z of [-0.42, 0.42]) k.box(x, -0.27, z, 0.05, 0.34, 0.05, WOOD);
  k.box(0, -0.03, 0, 1.16, 0.14, 1.16, TILE, [0.72, 0.72]);
  k.box(0, 0.17, 0, 0.62, 0.27, 0.58, PAPER);
  for (const x of [-0.33, 0.33]) for (const z of [-0.31, 0.31]) k.box(x, 0.17, z, 0.04, 0.28, 0.04, RED);
  k.box(0, 0.41, 0, 0.94, 0.2, 0.94, TILE, [0.42, 0.3]);
  k.box(0.5, -0.16, 0.5, 0.09, 0.14, 0.09, LAMP).box(-0.5, -0.16, 0.5, 0.09, 0.14, 0.09, LAMP);
  return k;
}

function stairs() {
  const k = new Kit();
  const n = 9;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    k.box(0, -0.45 + t * 0.9, 0.45 - t * 0.9, 0.5, 0.05, 0.13, WOOD);
    if (i % 2 === 0) for (const x of [-0.26, 0.26]) k.box(x, -0.34 + t * 0.9, 0.45 - t * 0.9, 0.028, 0.24, 0.028, RED);
  }
  for (const x of [-0.26, 0.26]) k.box(x, -0.01 + 0.12, 0, 0.035, 0.035, 1.34, RED, [1, 1], Math.PI / 4);
  for (const x of [-0.26, 0.26]) k.box(x, -0.02, 0, 0.04, 0.08, 1.3, WOOD, [1, 1], Math.PI / 4);
  return k;
}

/** A walkway from one side of the shaft to the other. */
function bridge() {
  const k = new Kit();
  k.box(0, -0.2, 0, 3.4, 0.07, 0.46, WOOD);
  k.box(0, -0.155, 0, 3.4, 0.015, 0.4, MAT);
  for (const z of [-0.22, 0.22]) {
    k.box(0, 0.05, z, 3.4, 0.04, 0.04, RED).box(0, -0.06, z, 3.4, 0.02, 0.02, RED);
    for (let i = 0; i <= 10; i++) k.box(-1.65 + i * 0.33, -0.05, z, 0.04, 0.26, 0.04, RED);
    for (const x of [-0.825, 0.825]) k.box(x, 0.15, z, 0.1, 0.14, 0.1, LAMP);
  }
  return k;
}

type Piece = { x: number; y: number; ring: number; q: THREE.Quaternion; seed: number };

/** Phones see a narrow slice of the shaft, so they get only its inner wall. */
function layout(wide: boolean) {
  let state = 7;
  const rnd = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const sets: Piece[][] = [[], [], [], []];
  const basis = new THREE.Matrix4();
  const dirs = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
  const facing = (up: number, front: number) => {
    // front 0: towards us; 1 and 2: along the wall
    const u = new THREE.Vector3(dirs[up][0], dirs[up][1], 0);
    const f = front === 0 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(-u.y, u.x, 0).multiplyScalar(front === 1 ? 1 : -1);
    basis.makeBasis(new THREE.Vector3().crossVectors(u, f), u, f);
    return new THREE.Quaternion().setFromRotationMatrix(basis);
  };
  for (let ring = 0; ring < RINGS; ring++) {
    for (let i = -3; i <= 3; i++) {
      for (let j = -3; j <= 3; j++) {
        const shell = Math.max(Math.abs(i), Math.abs(j));
        if (shell < 2 || (!wide && shell > 2) || rnd() > (shell === 2 ? 0.66 : 0.5)) continue;
        const up = Math.floor(rnd() * 4);
        const r = rnd();
        const kind = r < 0.6 ? 0 : r < 0.84 ? 1 : 2;
        const q = facing(up, rnd() < 0.62 ? 0 : 1 + Math.floor(rnd() * 2));
        sets[kind].push({ x: i * STEP, y: j * STEP, ring, q, seed: rnd() });
      }
    }
    if (ring % 4 === 2) {
      const up = Math.floor(rnd() * 4);
      const off = (rnd() < 0.5 ? -1 : 1) * STEP * 0.95;
      sets[3].push({ x: dirs[up][0] * off, y: dirs[up][1] * off, ring, q: facing(up, 0), seed: rnd() });
    }
  }
  return sets;
}

function build(kit: Kit, pieces: Piece[]) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(kit.pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(kit.nor, 3));
  g.setAttribute("aFace", new THREE.Float32BufferAttribute(kit.face, 4));
  g.setAttribute("aMat", new THREE.Float32BufferAttribute(kit.mat, 1));
  const put = (name: string, size: number, get: (p: Piece) => number[]) =>
    g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(pieces.flatMap(get)), size));
  put("aAt", 4, (p) => [p.x, p.y, -p.ring * STEP, p.ring]);
  put("aRot", 4, (p) => [p.q.x, p.q.y, p.q.z, p.q.w]);
  put("aSeed", 1, (p) => [p.seed]);
  g.instanceCount = pieces.length;
  return g;
}

/**
 * An endless castle of paper rooms, with up in every direction. A tap makes the whole place turn
 * and lock into a new shape, dragging twists it, doors slide open near the finger.
 */
export default function Castle() {
  const hands = useHands();
  const wide = useThree((s) => s.size.width / s.size.height > 1.1);
  const group = useRef<THREE.Group>(null);
  const gl = useMemo(() => {
    const sets = layout(wide);
    const geometry = [room(), tower(), stairs(), bridge()].map((k, i) => build(k, sets[i]));
    const uniforms = {
      uTravel: { value: 0 },
      uTwist: { value: 0 },
      uTurn: { value: new Array<number>(RINGS).fill(0) },
      uTouch: { value: new THREE.Vector3() },
      uTime: { value: 0 },
      uLevel: { value: 0 },
      uFlash: { value: 0 },
      uFocus: { value: new THREE.Vector4(0, 0, 1, 1) },
    };
    return {
      geometry,
      uniforms,
      castle: new THREE.ShaderMaterial({ vertexShader: castleVertex, fragmentShader: castleFragment, uniforms }),
      deep: new THREE.ShaderMaterial({ vertexShader: deepVertex, fragmentShader: deepFragment, uniforms, depthWrite: false }),
    };
  }, [wide]);
  useEffect(
    () => () => {
      for (const g of gl.geometry) g.dispose();
      gl.castle.dispose();
      gl.deep.dispose();
    },
    [gl],
  );

  const sim = useRef({
    tracker: new SectionTracker(),
    look: [] as number[],
    travel: 0,
    rush: 0,
    lastY: 0,
    twist: 0,
    twistV: 0,
    roll: 0,
    turn: new Float32Array(RINGS),
    speed: new Float32Array(RINGS),
    goal: new Float32Array(RINGS),
    wait: new Float32Array(RINGS).fill(-1),
    way: new Int8Array(RINGS).fill(1),
    next: 3,
    cut: false,
  });

  useFrame((state, delta) => {
    const S = sim.current;
    const h = hands.current;
    const s = sceneState;
    const u = gl.uniforms;
    const dt = Math.min(delta, 0.04);
    const span = RINGS * STEP;
    const at = S.tracker.update(delta);
    const [fx, fy, roll, speed, level, fall, floor] = blendLooks(wide ? WIDE : PHONE, at, S.look);

    /** The whole castle turns, nearest rooms first. */
    const shift = (both: boolean) => {
      const way = Math.random() < 0.5 ? 1 : -1;
      for (let r = 0; r < RINGS; r++) {
        const depth = (((r * STEP - S.travel) % span) + span) % span;
        S.wait[r] = 0.02 + depth * 0.016;
        S.way[r] = both && r % 2 ? -way : way;
      }
      u.uFlash.value = 1;
    };
    if (h.tap) {
      h.tap = null;
      shift(true);
    }
    const cut = at > 0.06;
    if (cut && !S.cut && !s.sub) shift(false);
    S.cut = cut;
    S.next -= dt;
    if (S.next < 0) {
      S.next = 1.4 + Math.random() * 1.6;
      const r = Math.floor(Math.random() * RINGS);
      S.wait[r] = 0;
      S.way[r] = Math.random() < 0.5 ? 1 : -1;
    }
    for (let r = 0; r < RINGS; r++) {
      if (S.wait[r] >= 0 && (S.wait[r] -= dt) < 0) {
        S.goal[r] += (S.way[r] * Math.PI) / 2;
        S.wait[r] = -1;
      }
      // swings a little past its place, then locks
      S.speed[r] += ((S.goal[r] - S.turn[r]) * 62 - S.speed[r] * 10.5) * dt;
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

    S.rush = damp(S.rush, clamp(s.y - S.lastY, -300, 300) * 0.006, 8, dt);
    S.lastY = s.y;
    S.travel += speed * dt + S.rush;
    u.uTravel.value = ((S.travel % span) + span) % span;
    u.uTime.value += dt;
    u.uFlash.value = damp(u.uFlash.value, 0, 3, dt);

    const t = Math.tan(degToRad((state.camera as THREE.PerspectiveCamera).fov / 2));
    const aspect = state.size.width / state.size.height;
    S.roll = damp(S.roll, roll + Math.sin(u.uTime.value * 0.12) * 0.12, 4, dt);
    if (group.current) {
      group.current.rotation.set(Math.atan(fy * t), -Math.atan(fx * t * aspect), 0, "YXZ");
      group.current.rotateZ(S.roll + state.pointer.x * 0.05);
    }
    // the far end moves with the camera, so ask where it really is
    const end = new THREE.Vector3(0, 0, -400).applyQuaternion(group.current!.quaternion).add(new THREE.Vector3(0, 0, 6)).project(state.camera);
    u.uFocus.value.set(end.x, end.y, fall, floor);
    u.uTouch.value.set(state.pointer.x, state.pointer.y, damp(u.uTouch.value.z, h.active > 0 ? 1 : 0, 5, dt));
    const bright = level * (1 - s.workVis * 0.3) * (s.sub ? 0.8 : 1);
    u.uLevel.value = damp(u.uLevel.value, appState.ready ? bright : 0, 3, dt);
  });

  return (
    <>
      <mesh position={[0, 0, -70]} material={gl.deep} frustumCulled={false} renderOrder={-10}>
        <planeGeometry args={[240, 120]} />
      </mesh>
      <group ref={group} position={[0, 0, 6]}>
        <group position={[0, 0, -6]}>
          {gl.geometry.map((g, i) => (
            <mesh key={i} geometry={g} material={gl.castle} frustumCulled={false} />
          ))}
        </group>
      </group>
    </>
  );
}
