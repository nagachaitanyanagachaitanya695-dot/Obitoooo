"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { appState } from "@/lib/state";
import { sceneState, smoothstep } from "../sceneState";
import { blendLooks, SectionTracker } from "../sections";
import { useHands } from "../hands";
import { flame } from "../flame";
import { loadKit, type Kit } from "./kit";
import { ease, Life } from "./life";
import { Flights } from "./flights";
import { BEAM, Glow } from "./glow";
import { Flock, parasols } from "./paper";
import { facing, overture, plan, PY, PZ, random, type Unit } from "./plan";
import { Floor } from "./floor";
import { Shots } from "./shots";
import { fragment, skyFragment, skyVertex, veilFragment, vertex } from "./shader";

const { damp, clamp, degToRad } = THREE.MathUtils;
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** The camera falls along a slope: this many metres down for each metre ahead. */
const SLOPE = 0.5;
const START = 30;
/** The great floor lies here, and ends this far ahead. Past its edge there is only the drop. */
const FLOOR = START - 5.4;
const EDGE = 21.4;
/** The space over the great floor, where only the pieces placed by hand hang. */
const inHall = (y: number, z: number) => y > FLOOR - 9 && y < FLOOR + 27 && z > -62 && z < 16;
const fallen = (t: number) => (t < 14 ? 0 : t < 32 ? ((t - 14) * (t - 14)) / 36 * SLOPE : (t - 23) * SLOPE);
const GATE_FIRST = 52;
const GATE_EVERY = 58;

// Lamp colours: gold, red lanterns, moonlit paper. First where the light is faint, then where it is strong.
const DIM = [[1, 0.2, 0.035], [1, 0.05, 0.02], [0.1, 0.26, 1]];
const BRIGHT = [[1.5, 0.84, 0.27], [1.6, 0.24, 0.1], [0.16, 0.56, 1.75]];

// Each section: yaw, pitch, roll (degrees), aside (part of the shaft), field of view, vanishing
// point x and y (-1..1), brightness, then the shade behind the words: centre, width, strength
const WIDE = [
  [-24, -8, 3, -0.38, 62, 0, 0, 1, 0, 0.62, 0.55],
  [-32, -16, 7, -0.1, 62, 0, 0, 0.5, 0.5, 1, 0.5],
  [0, -34, -16, 0, 66, 0, 0, 0.8, 0.5, 0.75, 0.55],
  [-14, -12, 10, 0.1, 62, 0, 0, 0.55, 0.5, 1, 0.3],
  [16, -6, -10, -0.15, 60, 0, 0, 0.6, 0.5, 1, 0.45],
  [-8, -22, 14, 0, 62, 0.3, 0, 0.75, 0.2, 0.8, 0.6],
  [10, 8, -8, 0, 60, 0, 0, 0.6, 0.5, 1, 0.45],
  [-16, -10, 12, 0.1, 60, 0, 0, 0.6, 0.5, 1, 0.45],
  [8, -16, -12, 0, 62, 0.3, 0, 0.75, 0.2, 0.8, 0.6],
  [-10, -20, 10, 0, 62, 0, 0, 0.6, 0.5, 1, 0.5],
  [14, 4, -10, 0, 60, 0, 0, 0.6, 0.5, 1, 0.5],
  [-6, -14, 12, 0, 62, -0.3, 0, 0.75, 0.8, 0.8, 0.6],
  [12, -24, -14, 0, 62, 0, 0, 0.6, 0.5, 1, 0.5],
  [-10, -6, 8, 0, 60, 0, 0, 0.6, 0.5, 1, 0.5],
  [0, -30, 0, 0, 64, 0, 0, 0.95, 0.5, 0.5, 0.5],
];
const PHONE = WIDE.map((l, i) =>
  i === 0 ? [-14, -7, 4, -0.15, 79, 0, 0, 1.2, 0, 0.95, 0.4] : [l[0] * 0.8, l[1], l[2], l[3], 74, 0, 0, l[7] * 0.95, 0.5, 3, 0.4],
);

/** What the view does when nobody touches it, one after another: turns of gravity (half circles), a look up or down, a look aside (degrees). */
const TURNS = [[0.5, 0, 0], [0, -20, 24], [2, 0, 0], [0, 15, -28], [1, 0, 0], [0.5, 10, 16], [0, -26, -12]];

type Batch = { mesh: THREE.Mesh; data: Float32Array; buffer: THREE.InstancedInterleavedBuffer; n: number; max: number; order: number };

/** Something small that floats past: a paper lantern, a painted door or a parasol. */
type Drifter = {
  kind: number;
  t: number;
  side: number;
  far: number;
  hang: THREE.Vector3;
  off: THREE.Vector3;
  vel: THREE.Vector3;
  turn: THREE.Quaternion;
  spin: THREE.Vector3;
  hue: number;
  flare: number;
  seed: number;
  /** Parasols only: how far it is open, how fast that changes, how long it stays shut, how far and fast it spins. */
  open: number;
  opening: number;
  shut: number;
  angle: number;
  rate: number;
};
const PARASOL = -1;

function World({ kit, wide }: { kit: Kit; wide: boolean }) {
  const hands = useHands();
  const R = wide ? 14.4 : 7.4;
  const horizon = wide ? 108 : 74;
  const near = wide ? 21 : 9;
  const mid = wide ? 32 : 14.5;
  const deep = wide ? 56 : 32;

  const world = useMemo(() => {
    // the same place counts wherever the castle repeats itself
    const hall = (y: number, z: number) => [-PY, 0, PY].some((a) => [-PZ, 0, PZ].some((b) => inHall((y % PY) + a, (z % PZ) + b)));
    const units = plan(kit.kinds, R, hall);
    const opening = overture(kit.kinds, wide);
    for (const u of opening) u.at.y += FLOOR;
    const shared = {
      uWood: { value: kit.wood },
      uLight: { value: kit.light },
      uShine: { value: kit.shine },
      uBias: { value: 0 },
      uEye: { value: new THREE.Matrix3() },
      uLens: { value: new THREE.Vector4() },
      uShift: { value: new THREE.Vector2() },
      uPixel: { value: 0.001 },
      uDim: { value: DIM.map((c) => new THREE.Vector3(...c)) },
      uBright: { value: BRIGHT.map((c) => new THREE.Vector3(...c)) },
      uAbove: { value: new THREE.Vector3(0.02, 0.17, 0.68) },
      uBelow: { value: new THREE.Vector3(0.2, 0.022, 0.03) },
      uAhead: { value: new THREE.Vector3(0.01, 0.09, 0.4) },
      uMistUp: { value: new THREE.Vector3(0.002, 0.018, 0.085) },
      uMistDown: { value: new THREE.Vector3(0.014, 0.004, 0.022) },
      uMistFar: { value: new THREE.Vector3(0.006, 0.05, 0.19) },
      uMistLamp: { value: new THREE.Vector3(0.22, 0.072, 0.013) },
      uShaft: { value: new THREE.Vector4(0, 1, 0, 0) },
      uThick: { value: wide ? 0.0118 : 0.0142 },
      uLamp: { value: 4.6 },
      uPaper: { value: wide ? 0.3 : 0.4 },
      uDark: { value: 0 },
      uFire: { value: [new THREE.Vector3(), new THREE.Vector3()] },
      uFireTone: { value: [new THREE.Vector3(), new THREE.Vector3()] },
      uShade: { value: new THREE.Vector4(0, 1, 0, 1) },
      uVeil: { value: new THREE.Vector4(0, 0.5, 0, 0.4) },
      uScreen: { value: new THREE.Vector2(1, 1) },
      uFloor: { value: 0 },
    };
    const group = new THREE.Group();
    const mirrored = new THREE.Scene();
    const floor = new Floor(shared, wide);
    group.add(floor.mesh);
    const sky = new THREE.Mesh(
      new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)),
      new THREE.ShaderMaterial({ vertexShader: skyVertex, fragmentShader: skyFragment, uniforms: shared, depthWrite: false, depthFunc: THREE.LessEqualDepth }),
    );
    sky.frustumCulled = false;
    sky.renderOrder = -7;
    const veil = new THREE.Mesh(
      sky.geometry,
      new THREE.ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: veilFragment,
        uniforms: shared,
        depthWrite: false,
        depthTest: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.ZeroFactor,
        blendDst: THREE.SrcColorFactor,
      }),
    );
    veil.frustumCulled = false;
    veil.renderOrder = -4.5;
    group.add(sky, veil);
    const paint = (defines: Record<string, number>, own: Record<string, THREE.IUniform> = {}) =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        defines,
        side: defines.MIRROR ? THREE.BackSide : THREE.FrontSide,
        uniforms: { ...shared, ...own },
      });
    const plain = paint({});
    const flipped = paint({ MIRROR: 1 });
    const total = new Map<number, number>();
    for (const u of units) for (const p of u.parts) total.set(p.kind, (total.get(p.kind) ?? 0) + 1);
    const batches: Batch[][] = kit.kinds.map((k, i) => {
      const block = ["room", "hall", "lattice", "steps"].includes(k.name);
      const rich = paint(
        { NEAR: 1 },
        {
          uRoom: {
            value:
              k.name === "corridor"
                ? new THREE.Vector4(1.2, -1.2, 0.34, 1)
                : k.name === "pavilion"
                  ? new THREE.Vector4(2.7, -2.7, 0.5, 1)
                  : new THREE.Vector4(1.5, -2.1, 0.34, block ? 1 : 0),
          },
          uLamps: {
            value: Array.from({ length: 6 }, (_, j) => (k.lamps[j] ? new THREE.Vector4(...k.lamps[j].slice(0, 3), 1) : new THREE.Vector4(0, -99, 0, 0))),
          },
        },
      );
      // close, middle, far, mirrored, and farther still: near things are drawn first and hide the rest
      return [...k.lods, k.lods[2], k.lods[2]].map(([start, count], lod) => {
        const max = Math.max((total.get(i) ?? 0) * 8, 24);
        const data = new Float32Array(max * 12);
        const buffer = new THREE.InstancedInterleavedBuffer(data, 12).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedInterleavedBuffer;
        const g = new THREE.InstancedBufferGeometry();
        for (const name in kit.shape) g.setAttribute(name, kit.shape[name]);
        g.setIndex(new THREE.BufferAttribute(kit.index.slice(start, start + count), 1));
        g.setAttribute("iAt", new THREE.InterleavedBufferAttribute(buffer, 4, 0));
        g.setAttribute("iTurn", new THREE.InterleavedBufferAttribute(buffer, 4, 4));
        g.setAttribute("iLife", new THREE.InterleavedBufferAttribute(buffer, 4, 8));
        g.instanceCount = 0;
        const mesh = new THREE.Mesh(g, lod < 2 ? rich : lod === 3 ? flipped : plain);
        mesh.frustumCulled = false;
        const order = lod === 4 ? -7.5 : -10 + lod;
        mesh.renderOrder = order;
        (lod === 3 ? mirrored : group).add(mesh);
        return { mesh, data, buffer, n: 0, max, order };
      });
    });

    // ---- lanterns and painted doors that drift past
    // chosen so that none starts out behind the headline or the sword's guard
    const rnd = random(wide ? 42647 : 73784);
    const lantern = kit.kinds.findIndex((k) => k.name === "lantern");
    const door = kit.kinds.findIndex((k) => k.name === "door");
    const downs = [new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.3, 1, 0), new THREE.Vector3(-0.3, 1, 0), new THREE.Vector3(0, -1, 0)];
    const drifters: Drifter[] = Array.from({ length: wide ? 18 : 12 }, (_, i) => {
      const lamp = i % 2 === 0;
      return {
        kind: lamp ? lantern : door,
        t: 4 + i * (44 / (wide ? 18 : 12)),
        side: i * 2.4 + rnd(),
        far: (wide ? 4.4 : 2.7) + rnd() * (wide ? 5 : 3),
        hang: lamp ? downs[Math.floor(rnd() * downs.length)] : new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(),
        off: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        turn: lamp ? new THREE.Quaternion() : new THREE.Quaternion(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(),
        spin: new THREE.Vector3(),
        hue: !lamp || rnd() < 0.55 ? 0 : rnd() < 0.7 ? 1 : 2,
        flare: 0,
        seed: rnd(),
        ...{ open: 1, opening: 0, shut: 0, angle: 0, rate: 0 },
      };
    });
    const shades = wide ? 7 : 5;
    for (let i = 0; i < shades; i++)
      drifters.push({
        kind: PARASOL,
        t: 11 + i * (wide ? 4.6 : 6.4),
        side: wide && !i ? 0.62 : i * 2.1 + 0.5 + rnd() * 0.8,
        far: wide && !i ? 8.5 : (wide ? 4.6 : 2.6) + rnd() * (wide ? 3.6 : 1.6),
        hang: new THREE.Vector3((rnd() - 0.5) * 0.9, 1, 0.25 + rnd() * 0.5).normalize(),
        off: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        turn: new THREE.Quaternion(),
        spin: new THREE.Vector3(),
        hue: i % 4,
        flare: 0,
        seed: rnd(),
        ...{ open: 1, opening: 0, shut: 0, angle: rnd() * 6, rate: 0 },
      });
    const shade = parasols(shared, shades);
    const flock = new Flock(shared, wide ? 40 : 24, random(5));
    const glow = new Glow(shared, 220);
    group.add(glow.mesh);
    for (const p of [shade, flock.paper]) {
      group.add(p.mesh);
      mirrored.add(p.mirrored);
    }
    // tatami catches the lamplight best
    const bright = kit.kinds.map((k) => (k.name === "court" ? 1.9 : 1));
    const kindOf = (name: string) => kit.kinds.findIndex((k) => k.name === name);

    const life = new Life(units, opening, wide);
    const flights = new Flights(kit.kinds, wide);
    const shots = new Shots();
    // rooms with one open side, from which light falls out into the mist
    const beams = kit.kinds.map((k) => ["room", "hall", "lattice", "steps"].includes(k.name));
    return { units, opening, life, flights, shots, beams, shared, group, mirrored, floor, sky, veil, batches, drifters, shade, flock, glow, bright, gate: kindOf("gate"), lantern, stand: kindOf("stand"), railing: kindOf("railing") };
  }, [kit, R, wide]);

  useEffect(
    () => () => {
      world.floor.dispose();
      world.shade.dispose();
      world.flock.dispose();
      world.glow.dispose();
      world.sky.geometry.dispose();
      (world.sky.material as THREE.Material).dispose();
      (world.veil.material as THREE.Material).dispose();
      for (const kind of world.batches)
        for (const b of kind) {
          b.mesh.geometry.dispose();
          (b.mesh.material as THREE.Material).dispose();
        }
    },
    [world],
  );

  const sim = useRef({
    open: false,
    lite: 0,
    frame: 0,
    tracker: new SectionTracker(),
    look: [] as number[],
    travel: 0,
    drift: 0,
    lit: 0,
    px: 0,
    py: 0,
    touch: 0,
    roll: 0,
    rollV: 0,
    waves: [] as { x: number; y: number; z: number; t: number; id: number; big: number }[],
    waveId: 1,
    order: [] as number[],
    spots: [] as { u: Unit; x: number; y: number; z: number; d: number }[],
    spotCount: 0,
    hung: [] as THREE.Vector4[],
    knock: null as THREE.Vector3 | null,
    eye: null as THREE.Vector3 | null,
    calm: false,
    /** The castle tips over by itself: how far, since when, which way, and how long nobody has touched it. */
    tip: 0,
    tipAt: 0,
    tipWay: 1,
    tipKind: -1,
    nod: 0,
    swing: 0,
    idle: 0,
    kick: 0,
    tiltX: 0,
    tiltY: 0,
  });
  const T = useMemo(
    () => ({
      q: new THREE.Quaternion(),
      q2: new THREE.Quaternion(),
      e: new THREE.Euler(0, 0, 0, "YXZ"),
      m: new THREE.Matrix4(),
      v: new THREE.Vector3(),
      w: new THREE.Vector3(),
      ray: new THREE.Vector3(),
      right: new THREE.Vector3(),
      up: new THREE.Vector3(),
      back: new THREE.Vector3(),
      clearTo: new THREE.Color(),
      moved: new THREE.Vector3(),
      hand: new THREE.Vector3(),
      here: new THREE.Vector3(),
      from: new THREE.Vector3(),
      to: new THREE.Vector3(),
      tone: new THREE.Vector3(),
      side: new THREE.Vector3(),
      way: new THREE.Vector3(),
      axes: { right: new THREE.Vector3(), up: new THREE.Vector3(), back: new THREE.Vector3() },
      gate: [0, 1, 2, 3].map((i) => facing(new THREE.Vector3(Math.sin((i * Math.PI) / 2), Math.cos((i * Math.PI) / 2), 0), new THREE.Vector3(0, 0, 1))),
    }),
    [],
  );

  // Made ready while the intro still plays, so the first look has no hitch
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    let here = true;
    world.group.visible = false;
    gl.initTexture(kit.wood);
    gl.initTexture(kit.light);
    gl.setRenderTarget(world.floor.mirror); // like the page's effects, which also draw into a picture first
    const ready = [world.group, world.mirrored].map((part) => gl.compileAsync(part, camera));
    gl.setRenderTarget(null);
    Promise.all(ready).then(() => {
      if (here) sim.current.open = world.group.visible = true;
    });
    return () => {
      here = false;
    };
  }, [gl, camera, kit, world]);

  useEffect(() => {
    // for people who asked their device for less motion the castle glows but stands still
    sim.current.calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (sim.current.calm) return;
    // Android hands out the tilt freely; iPhones ask first, so they are left alone
    const ask = (window.DeviceOrientationEvent as unknown as { requestPermission?: unknown } | undefined)?.requestPermission;
    if (ask || !window.matchMedia("(pointer: coarse)").matches) return;
    let restX: number | null = null;
    let restY: number | null = null;
    const on = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      restX = restX === null ? e.gamma : restX + (e.gamma - restX) * 0.01;
      restY = restY === null ? e.beta : restY + (e.beta - restY) * 0.01;
      sim.current.tiltX = clamp((e.gamma - restX) / 18, -1, 1);
      sim.current.tiltY = clamp((restY - e.beta) / 18, -1, 1);
    };
    window.addEventListener("deviceorientation", on);
    return () => window.removeEventListener("deviceorientation", on);
  }, []);

  useFrame((state, delta) => {
    const S = sim.current;
    if (!S.open) return;
    const h = hands.current;
    const s = sceneState;
    const u = world.shared;
    const dt = Math.min(delta, 0.05);
    const time = state.clock.elapsedTime;
    // phones that can't keep up see less far, through thicker haze
    S.lite = damp(S.lite, s.lite ? 1 : 0, 2, dt);
    const reach = horizon * (1 - 0.34 * S.lite);
    u.uThick.value = (wide ? 0.0118 : 0.0142) * (1 + 0.5 * S.lite);
    S.frame++;
    const { width, height } = state.size;
    const aspect = width / height;

    // ---------- where we are
    const at = S.tracker.update(delta);
    const look = blendLooks(wide ? WIDE : PHONE, at, S.look);
    if (!S.calm) S.drift += dt * 0.6 * smoothstep(0.1, 1, at);
    S.travel = damp(S.travel, s.h * 13, 9, dt);
    const travel = S.drift + S.travel;
    if (appState.ready) S.lit += dt;
    S.touch = damp(S.touch, h.active > 0 || h.down ? 1 : 0, 5, dt);
    h.active = Math.max(0, h.active - dt);
    S.px = damp(S.px, clamp(state.pointer.x + S.tiltX * 1.6, -1.8, 1.8), 6, dt);
    S.py = damp(S.py, clamp(state.pointer.y + S.tiltY * 1.6, -1.8, 1.8), 6, dt);

    // dragging turns gravity; let go and it falls into the nearest quarter turn
    if (h.dx && h.down) {
      S.rollV = clamp((h.dx / Math.max(width, 500)) * 1.9 / Math.max(dt, 0.008), -5, 5);
      S.roll += (h.dx / Math.max(width, 500)) * 1.9;
    } else {
      const rest = Math.round((S.roll + S.rollV * 0.22) / (Math.PI / 2)) * (Math.PI / 2);
      if (!h.down) S.rollV += ((rest - S.roll) * 22 - S.rollV * 6.5) * dt;
      else S.rollV *= Math.exp(-8 * dt);
      S.roll += S.rollV * dt;
    }
    h.dx = h.dy = 0;

    // left alone, the castle tips onto its side now and then, and rights itself again
    S.idle = h.down || h.active > 0 || S.calm || s.sub || S.lit < 4 ? 0 : S.idle + dt;
    if (!S.tipAt && S.idle > 6.5) {
      S.tipAt = time;
      S.tipKind = (S.tipKind + 1) % TURNS.length;
      S.tipWay = Math.random() < 0.5 ? 1 : -1;
    }
    if (S.tipAt) {
      const k = time - S.tipAt;
      const [turns, nod, swing] = TURNS[S.tipKind];
      const there = ease(k / 2.4) - ease((k - 5.6) / 2.4);
      // once right round, or over and back again
      S.tip = S.tipWay * Math.PI * (turns === 2 ? 2 * ease(k / 6.4) : turns * there);
      S.nod = nod * there;
      S.swing = S.tipWay * swing * there;
      if (h.down || k > 8.2) {
        S.roll += S.tip % (Math.PI * 2);
        S.tip = S.nod = S.swing = S.tipAt = S.idle = 0;
      }
    }
    S.kick *= Math.exp(-5 * dt);

    const sway = S.calm ? 0.2 : wide ? 1 : 1.5;
    const yaw = degToRad(look[0] - S.px * (S.calm ? 1 : 5) + Math.sin(time * 0.31) * 3.1 * sway + Math.sin(time * 0.117) * 4 * sway + S.swing);
    const pitch = degToRad(look[1] + S.py * 3.5 + Math.sin(time * 0.26 + 1) * 2.1 * sway + S.kick * 1.3 + S.nod);
    s.turned = S.roll;
    const roll = degToRad(look[2] + Math.sin(time * 0.21 + 2) * 2.6) + S.roll + S.tip + (S.calm ? 0 : clamp(s.vel / 9000, -0.22, 0.22));
    T.e.set(pitch, yaw, roll);
    T.q.setFromEuler(T.e);
    T.m.makeRotationFromQuaternion(T.q);
    T.m.extractBasis(T.right, T.up, T.back);
    const float = S.calm ? 0.2 : 1;
    const cx = look[3] * R + S.px * 0.7 + (Math.sin(time * 0.29) * 0.95 + Math.sin(time * 0.131 + 1) * 1.2) * float;
    const cy = START - fallen(travel) + S.py * 0.5 + (Math.sin(time * 0.37 + 0.6) * 0.8 + Math.sin(time * 0.153) * 1.3) * float;
    const cz = -travel + Math.sin(time * 0.23 + 2) * 1.5 * float;
    u.uEye.value.setFromMatrix4(T.m).transpose();
    const fov = degToRad(look[4] + Math.min(Math.abs(s.vel) / 260, 12) + s.suck * 8 + S.kick * 2.5);
    const ly = 1 / Math.tan(fov / 2);
    const lx = ly / aspect;
    const zn = 0.25;
    const zf = reach + 20;
    u.uLens.value.set(lx, ly, (zf + zn) / (zn - zf), (2 * zf * zn) / (zn - zf));
    const sx = look[5];
    const sy = look[6];
    u.uShift.value.set(sx, sy);
    u.uBias.value = s.bias;
    const px = s.px;
    u.uPixel.value = 1 / (ly * 0.5 * height * px);
    u.uScreen.value.set(width * px, height * px);
    u.uDark.value = smoothstep(0, 0.6, S.lit) * (1 - s.workVis * 0.72) * (s.sub ? 0.4 : 1);
    u.uShade.value.set(look[8], look[9], look[10], look[7]);
    const top = 1 - smoothstep(0, 0.9, at);
    if (wide) u.uVeil.value.set(0.95, 0.72, 0.5 * top, 0.36); // the menu stands up there
    else u.uVeil.value.set(0.3 * top + 0.2, 0.6, 0.6 * top, 0.34);

    u.uShaft.value.set(cx, R, cy, smoothstep(0.4, 2.4, S.lit));

    // the pointer, as a line into the castle
    T.ray.set((S.px - sx) / lx, (S.py - sy) / ly, -1).normalize().applyQuaternion(T.q);
    const rx = T.ray.x;
    const ry = T.ray.y;
    const rz = T.ray.z;

    // ---------- the fire lights what is near
    const tan = Math.tan(degToRad(20)) * 6.6;
    const fx = flame.at.x / (tan * aspect);
    const fy = flame.at.y / tan;
    const D = wide ? 8 : 6;
    u.uFire.value[0].set(((fx - sx) * D) / lx - 1.6, ((fy - sy) * D) / ly + 0.8, -D);
    u.uFire.value[1].set(((fx - sx) * D) / lx + 1.8, ((fy - sy) * D) / ly - 0.6, -D + 1.5);
    u.uFireTone.value[0].copy(flame.tone).multiplyScalar(flame.power * 3.2);
    u.uFireTone.value[1].copy(flame.tone2).multiplyScalar(flame.power * 3.2);
    const { shots } = world;
    if (shots.light.power > 0) {
      const p = Math.min(1, shots.light.power);
      u.uFire.value[1].lerp(T.w.copy(shots.light.at).applyMatrix3(u.uEye.value), p);
      u.uFireTone.value[1].lerp(T.w.copy(shots.light.tone).multiplyScalar(9 * shots.light.power), p);
    }

    // ---------- a tap strikes the castle: the blow runs through it and everything shifts
    const strike = (x: number, y: number, z: number, big: number) => {
      if (S.waves.length > 3) return; // four blows at once are enough
      S.waves.push({ x, y, z, t: time, id: S.waveId++, big });
    };
    /** The sword sends a cut along `blow`: whatever room is in its way takes it. */
    const fire = (blow: THREE.Vector3, tone: THREE.Vector3, big: number, wait = 0) => {
      let struck: Unit | null = null;
      let far = 48;
      for (let i = 0; i < S.spotCount; i++) {
        const { u: o, x, y, z, d } = S.spots[i];
        const along = x * blow.x + y * blow.y + z * blow.z;
        const wideness = Math.min(o.r, 9) * 0.55;
        if (o.role === "fixed" || along < 5 || along > far || d * d - along * along > wideness * wideness) continue;
        struck = o;
        far = along;
      }
      T.here.set(cx, cy, cz);
      // it leaves from the middle of the blade
      const x = ((flame.at.x + 0.3) / (tan * aspect) - sx) * (D / lx);
      const y = ((flame.at.y + 0.35) / tan - sy) * (D / ly);
      T.from.copy(T.here).addScaledVector(T.right, x).addScaledVector(T.up, y).addScaledVector(T.back, -D);
      T.to.copy(T.here).addScaledVector(blow, Math.max(9, Math.min(far, 44) - 2.4));
      shots.shoot(T.from, T.to, tone, time, big, struck, wait);
      return struck;
    };
    const toned = (n: number) => T.tone.copy(n ? flame.tone2 : flame.tone).multiplyScalar(1.15);
    if (h.tap) {
      const nx = (h.tap.x / window.innerWidth) * 2 - 1;
      const ny = 1 - (h.tap.y / window.innerHeight) * 2;
      const blow = T.w.set((nx - sx) / lx, (ny - sy) / ly, -1).normalize().applyQuaternion(T.q).clone();
      fire(blow, toned(0), 1);
      fire(T.way.copy(blow).addScaledVector(T.right, 0.05).addScaledVector(T.up, 0.03).normalize(), toned(1), 0.8, 0.12);
      S.knock = blow;
      S.kick = 1;
      h.tap = null;
    }
    const LIFE = 2.1;
    const SPEED = 30;
    for (const w of S.waves) {
      if (time - w.t < reach / SPEED + LIFE + 0.2) continue;
      if (w.big)
        for (const unit of world.units) {
          const k = hash(unit.seed * 91 + w.id * 7.3);
          if (unit.role === "turn" || unit.role === "float") unit.quarters += k < 0.3 ? 1 : k < 0.42 ? 2 : 0;
        }
      w.t = -1e9;
      w.id = -1;
    }
    if (S.waves.some((w) => w.id < 0)) S.waves = S.waves.filter((w) => w.id > 0);

    // ---------- and with nobody near it plays by itself
    const { life } = world;
    const pick = () => {
      for (let i = 0; i < 12 && S.spotCount; i++) {
        const spot = S.spots[Math.floor(Math.random() * S.spotCount)];
        if (spot.u.cell && spot.d > 12 && spot.d < 58) return spot.u;
      }
      return null;
    };
    const pace = S.calm || S.lit < 2.2 ? 0 : 1;
    life.update(time, dt, travel, cy, pace, pick, () => {
      // left alone, the sword strikes by itself at a room we can see, clear of the words
      let best: (typeof S.spots)[number] | null = null;
      let good = 0.15;
      for (let i = 0; i < 16 && S.spotCount; i++) {
        const o = S.spots[Math.floor(Math.random() * S.spotCount)];
        if (o.u.role === "fixed" || o.d < 13 || o.d > 46) continue;
        const deep = -(o.x * T.back.x + o.y * T.back.y + o.z * T.back.z);
        if (deep < 9) continue;
        const vx = ((o.x * T.right.x + o.y * T.right.y + o.z * T.right.z) * lx) / deep + sx;
        const vy = ((o.x * T.up.x + o.y * T.up.y + o.z * T.up.z) * ly) / deep + sy;
        const worth = 1.2 - Math.abs(vx - 0.35) - Math.abs(vy - 0.25) - o.d * 0.008 + Math.random() * 0.5;
        if (worth > good && Math.abs(vx) < 0.95 && Math.abs(vy) < 0.9) {
          best = o;
          good = worth;
        }
      }
      if (!best) return;
      const blow = T.w.set(best.x, best.y, best.z).normalize().clone();
      const twice = Math.random() < 0.4;
      fire(blow, toned(flame.struck % 2), 0.9);
      if (twice) fire(T.way.copy(blow).addScaledVector(T.right, 0.09).normalize(), toned((flame.struck + 1) % 2), 0.75, 0.16);
      flame.struck++;
      s.pulse = Math.max(s.pulse, 0.6);
      S.kick = 0.45;
    });

    // whole rooms fly through the middle, except while the page is busy with something else
    T.e.set(degToRad(look[1]), degToRad(look[0]), 0);
    T.m.makeRotationFromEuler(T.e).extractBasis(T.axes.right, T.axes.up, T.axes.back);
    T.here.set(cx, cy, cz);
    const inside = FLOOR - cy < -0.4 && travel < EDGE + 2;
    world.flights.update(time, pace && S.lit > 3 && s.workVis < 0.4 && (S.lite < 0.5 || world.flights.list.length < 2) ? 1 : 0, T.here, T.axes, { x: 1 / lx, y: 1 / ly }, inside);

    // ---------- which parts are in sight, near ones first
    const { right, up, back } = T;
    const kr = Math.hypot(lx, 1 - sx);
    const kl = Math.hypot(lx, 1 + sx);
    const kt = Math.hypot(ly, 1 - sy);
    const kb = Math.hypot(ly, 1 + sy);
    let n = 0;
    const seen = (x: number, y: number, z: number, r: number) => {
      const depth = -(x * back.x + y * back.y + z * back.z);
      if (depth < -r || depth > reach + r) return false;
      const vx = (x * right.x + y * right.y + z * right.z) * lx;
      if (vx - (1 - sx) * depth > r * kr || -vx - (1 + sx) * depth > r * kl) return false;
      const vy = (x * up.x + y * up.y + z * up.z) * ly;
      return !(vy - (1 - sy) * depth > r * kt || -vy - (1 + sy) * depth > r * kb);
    };
    for (const unit of world.units) {
      const { off } = unit;
      const x = unit.at.x + off.x - cx;
      let z0 = (unit.at.z + off.z - cz) % PZ;
      let y0 = (unit.at.y + off.y - cy) % PY;
      z0 -= Math.ceil((z0 + reach) / PZ) * PZ - PZ;
      y0 -= Math.ceil((y0 + reach) / PY) * PY - PY;
      const r = unit.r + 5;
      for (let z = z0; z < reach; z += PZ)
        for (let y = y0; y < reach; y += PY) {
          const d = Math.sqrt(x * x + y * y + z * z);
          if (d > reach + r || !seen(x, y, z, r)) continue;
          // nothing hangs through the great floor
          if (unit.role === "float" && inHall(y + cy - off.y, z + cz - off.z)) continue;
          const spot = (S.spots[n] ??= { u: unit, x: 0, y: 0, z: 0, d: 0 });
          spot.u = unit;
          spot.x = x;
          spot.y = y;
          spot.z = z;
          spot.d = d;
          S.order[n] = n;
          n++;
        }
    }
    if (travel < 60)
      for (const unit of world.opening) {
        const x = unit.at.x + unit.off.x - cx;
        const y = unit.at.y + unit.off.y - cy;
        const z = unit.at.z + unit.off.z - cz;
        const d = Math.sqrt(x * x + y * y + z * z);
        if (!seen(x, y, z, unit.r + 2)) continue;
        const spot = (S.spots[n] ??= { u: unit, x: 0, y: 0, z: 0, d: 0 });
        spot.u = unit;
        spot.x = x;
        spot.y = y;
        spot.z = z;
        spot.d = d;
        S.order[n] = n;
        n++;
      }
    S.spotCount = n;
    S.order.length = n;
    const spots = S.spots;
    S.order.sort((a, b) => spots[a].d - spots[b].d);

    for (const kind of world.batches) for (const b of kind) b.n = 0;
    const floorY = FLOOR - cy;
    const hall = floorY < -0.4 && travel < EDGE + 2;
    const write = (b: Batch, x: number, y: number, z: number, q: THREE.Quaternion, size: number, open: number, lamp: number, hue: number) => {
      if (b.n >= b.max) return;
      // what starts nearest is drawn first, so it can hide the rest
      if (!b.n && b.order > -7.5) b.mesh.renderOrder = b.order + Math.min(Math.sqrt(x * x + y * y + z * z), 99) * 0.004;
      const a = b.data;
      const o = b.n++ * 12;
      a[o] = x;
      a[o + 1] = y;
      a[o + 2] = z;
      a[o + 3] = size;
      a[o + 4] = q.x;
      a[o + 5] = q.y;
      a[o + 6] = q.z;
      a[o + 7] = q.w;
      a[o + 8] = open;
      a[o + 9] = lamp;
      a[o + 10] = hue;
      a[o + 11] = 0;
    };
    const put = (kind: number, x: number, y: number, z: number, q: THREE.Quaternion, r: number, size: number, open: number, lamp: number, hue: number, fine = 1) => {
      const d = ((Math.sqrt(x * x + y * y + z * z) - r * 0.5) / Math.sqrt(size)) * fine;
      const lods = world.batches[kind];
      lamp *= world.bright[kind];
      // the margin that lets rooms slide out of their wall is generous: here we know where each part really is
      if (seen(x, y, z, r)) write(lods[d < near * (1 - S.lite) ? 0 : d < mid * (1 - 0.5 * S.lite) ? 1 : d < deep ? 2 : 4], x, y, z, q, size, open, lamp, hue);
      if (hall && y > floorY - r && d < (wide ? 66 : 44) && seen(x, 2 * floorY - y, z, r)) write(lods[3], x, y, z, q, size, open, lamp, hue);
    };
    // what hangs in the open: rooms step back into their wall to let it pass
    const hung = S.hung;
    let hangs = 0;
    for (let i = 0; i < n; i++) {
      const { u: o, x, y, z } = spots[i];
      if (o.role === "float" && z > -64 && z < 24) (hung[hangs++] ??= new THREE.Vector4()).set(x + cx, y, z, Math.min(o.r, 9) * 0.6);
    }
    const guests = world.flights.list;
    for (const f of guests) (hung[hangs++] ??= new THREE.Vector4()).set(f.at.x, f.at.y - cy, f.at.z - cz, Math.min(f.r, 9) * 0.66);
    const { glow } = world;
    glow.begin();

    // light falls out of an open room into the mist: drawn on the plane we see most of
    const beamReach = (wide ? 46 : 34) * (1 - S.lite);
    const beam = (x: number, y: number, z: number, q: THREE.Quaternion, size: number, power: number, hue: number) => {
      if (power < 0.06) return;
      const long = 3.4 * size;
      T.side.set(1, 0, 0).applyQuaternion(q);
      T.way.set(0, 1, 0).applyQuaternion(q);
      T.to.set(0, 0, 1).applyQuaternion(q);
      T.from.set(x, y, z).addScaledVector(T.way, 1.25 * size).addScaledVector(T.to, 1.4 * size + long);
      const dx = Math.abs(T.side.dot(T.from));
      const dy = Math.abs(T.way.dot(T.from));
      if (dx > dy) T.side.copy(T.way).multiplyScalar(1.5 * size);
      else T.side.multiplyScalar(3.1 * size);
      const [r, g, b] = BRIGHT[hue];
      glow.add(BEAM, T.from, T.side, T.to.multiplyScalar(long), T.tone.set(r, g, b), Math.min(power, 1.6) * 0.16);
    };

    // the lamps come on one after another, from here into the distance
    const lampLit = (d: number, seed: number) => {
      const k = (S.lit - 0.25) * 24 - d - seed * 9;
      if (k > 26) return 1;
      return k < 0 ? 0 : smoothstep(0, 9, k) * (1 + 1.6 * Math.exp(-k * 0.25));
    };

    for (let i = 0; i < n; i++) {
      const spot = spots[S.order[i]];
      const unit = spot.u;
      let { x, y } = spot;
      const z = spot.z;
      const seed = unit.seed;
      // the nearest things answer the pointer
      const along = x * rx + y * ry + z * rz;
      const miss = spot.d * spot.d - along * along;
      const wideness = 4 + along * 0.09;
      const close = along > 0 ? Math.exp(-miss / (2 * wideness * wideness)) * S.touch * clamp(1.5 - along / 70, 0, 1) : 0;

      let push = 0;
      let away: THREE.Vector3 | null = null;
      let thrown = 0;
      let angle = unit.quarters + unit.spin;
      let open = unit.role === "float" ? smoothstep(-0.25, 0.1, Math.sin(time * 0.17 + seed * 50)) : unit.door;
      let lamp = (0.72 + 0.6 * hash(seed * 33)) * (1 + 0.05 * Math.sin(time * 7 + seed * 90) * Math.sin(time * 3.1 + seed * 40));
      if (unit.dark) lamp *= 0.12;
      lamp += unit.flare;
      for (const m of life.moves) {
        if (m.unit !== unit) continue;
        const k = time - m.t;
        if (k < 0) continue;
        const out = ease(k / 0.8) * (1 - ease((k - 2.5) / 0.8));
        push += out * m.out;
        angle += m.quarters * ease((k - 0.75) / 1.5);
        if (m.away) {
          away = m.away;
          thrown = 3 * (1 - Math.exp(-k * 9)) * Math.exp(-k * 1.2) * (1 - ease((k - 2.4) / 1));
        }
        lamp += (m.away ? Math.exp(-k * 1.4) * ease(k / 0.15) : out) * m.flare;
        open = Math.max(open, out);
      }
      for (const w of S.waves) {
        const wx = x + cx - w.x;
        const wy = y + cy - w.y;
        const wz = z + cz - w.z;
        const k = time - w.t - Math.sqrt(wx * wx + wy * wy + wz * wz) / SPEED;
        if (k < 0) continue;
        const g = hash(seed * 91 + w.id * 7.3);
        const out = ease(k / 0.3) * (1 - ease((k - 1.35) / 0.75));
        lamp += 2.6 * Math.exp(-k * 2.4) * ease(k / 0.12) * w.big;
        open = Math.max(open, out);
        push += out * (S.calm ? 0.3 : g < 0.42 ? 2.6 : g < 0.8 ? 1.2 + g * 2.6 : 0.3);
        if (g < 0.42 && unit.role !== "slide" && !unit.own) angle += (g < 0.3 ? 1 : 2) * ease((k - 0.22) / 1.15);
      }
      open = Math.max(open, close);
      // a room right in front of us must not outshine the page's words
      lamp = (lamp + close * 1.1) * lampLit(spot.d, seed) * (0.5 + 0.5 * smoothstep(6, 24, spot.d));
      if (unit.role === "fixed") push = angle = 0;
      else if (unit.role === "float") {
        push = Math.sin(time * 0.5 + seed * 40) * 0.35 + push * 0.4;
        // it makes way for us
        const ahead = Math.exp(-(z + 4) * (z + 4) * 0.004);
        const aside = Math.hypot(x, y) || 1;
        const clear = (unit.r > 9 ? 0 : wide ? 9.5 : 6.5) * ahead;
        if (unit.r > 9) y += Math.sign(y || 1) * Math.max(0, 8 * ahead - Math.abs(y));
        else if (aside < clear) {
          x *= clear / aside;
          y *= clear / aside;
        }
        // and for a room that flies past
        for (const f of guests) {
          const gx = x - f.at.x + cx;
          const gy = y - f.at.y + cy;
          const gz = z - f.at.z + cz;
          const apart = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
          const need = (Math.min(unit.r, 9) + Math.min(f.r, 9)) * 0.68;
          if (apart > need) continue;
          const by = ((need - apart) * (need - apart)) / need / apart + ((need - apart) / apart) * 0.55;
          x += gx * by;
          y += gy * by;
        }
      } else push += close * 1.15 + (unit.role === "turn" || unit.role === "slide" ? life.roll(unit, y + cy, z + cz, time) : 0);
      // nothing slides into our face
      if (unit.role === "turn" || unit.role === "slide") push = Math.min(push, Math.max(0, Math.abs(x) - unit.parts[0].size * 2.7 - 4));

      if (unit.cell && spot.d < 56) {
        const { side, d } = unit.cell;
        const half = 3.6 * unit.cell.w;
        for (let i = 0; i < hangs; i++) {
          const f = hung[i];
          const pz = (f.z > z ? f.z - z : z - f.z) - half - f.w;
          if (pz > 4) continue;
          const py = (f.y > y ? f.y - y : y - f.y) - 3.6 - f.w;
          if (py > 4) continue;
          const past = (pz > 0 ? pz : 0) + (py > 0 ? py : 0);
          const room = Math.max(-d - 1, R - d - side * f.x - f.w - 0.3) + past * 2;
          if (past < 4 && room < push) push = room;
        }
      }

      const spin = T.q2.setFromAxisAngle(unit.out, (angle * Math.PI) / 2);
      const ox = x + unit.out.x * push + (away ? away.x * thrown : 0);
      const oy = y + unit.out.y * push + (away ? away.y * thrown : 0);
      const oz = z + unit.out.z * push + (away ? away.z * thrown : 0);
      for (const p of unit.parts) {
        T.v.copy(p.at).applyQuaternion(spin);
        T.q.copy(spin).multiply(p.turn);
        const qx = ox + T.v.x;
        const qy = oy + T.v.y;
        const qz = oz + T.v.z;
        put(p.kind, qx, qy, qz, T.q, p.r, p.size, open, lamp, unit.hue, unit.role === "float" ? 0.6 : 1);
        if (world.beams[p.kind] && open > 0.12 && spot.d < beamReach) beam(qx, qy, qz, T.q, p.size, open * lamp * (1 - spot.d / beamReach), unit.hue);
      }
    }

    // ---------- rooms on their way through the middle
    for (const f of guests) {
      const { mid } = kit.kinds[f.kind];
      T.v.subVectors(f.at, T.here);
      if (!seen(T.v.x, T.v.y, T.v.z, f.r)) continue;
      const far = T.v.length();
      T.v.sub(T.w.set(mid[0], mid[1], mid[2]).multiplyScalar(f.size).applyQuaternion(f.turn));
      const lamp = 1.35 * lampLit(far, f.seed);
      put(f.kind, T.v.x, T.v.y, T.v.z, f.turn, f.r, f.size, 1, lamp, f.hue, 0.6);
      if (world.beams[f.kind]) beam(T.v.x, T.v.y, T.v.z, f.turn, f.size, lamp * 1.2 * clamp(1.6 - far / 34, 0, 1), f.hue);
    }

    // ---------- the sword's cuts
    shots.update(dt, time, T.here, T, glow, !wide || S.lite > 0.5, (cut) => {
      strike(cut.to.x, cut.to.y, cut.to.z, cut.big * 0.75);
      const o = cut.unit;
      if (o) {
        const hangs = o.role === "float";
        const way = T.way.subVectors(cut.to, cut.from).normalize().clone();
        life.moves.push({ unit: o, t: time, quarters: o.role === "slide" ? 0 : 2, out: hangs ? 0 : 3.6, flare: 1.3, away: hangs ? way : undefined });
      }
      S.kick = Math.max(S.kick, 0.35 * cut.big);
    });
    glow.end();

    // ---------- great painted doors across the way, opening as we come
    const first = Math.max(0, Math.ceil((travel - 8 - GATE_FIRST) / GATE_EVERY));
    for (let i = first; i < first + 2; i++) {
      const way = GATE_FIRST + i * GATE_EVERY;
      const ahead = way - travel;
      if (ahead > reach) break;
      const q = T.gate[i % 4];
      T.v.set(0, -2.65, 0).applyQuaternion(q);
      const open = ease((23 - ahead) / 11);
      put(world.gate, T.v.x - cx * 0.6, T.v.y - fallen(way) + fallen(travel), T.v.z - ahead, q, 4, 1, open, (1 + open) * lampLit(ahead, 0), i % 3 === 2 ? 1 : 0);
    }

    // ---------- paper cranes: they come to the pointer, and a strike scatters them
    if (!S.calm) {
      T.moved.set(cx, cy, cz);
      S.eye ??= T.moved.clone();
      T.hand.copy(T.moved);
      T.moved.sub(S.eye);
      S.eye.copy(T.hand);
      const hand = S.touch > 0.3 ? T.hand.set(rx, ry, rz).multiplyScalar(wide ? 8.5 : 7) : null;
      const light = smoothstep(0.8, 2.6, S.lit) * (1 - 0.4 * smoothstep(0.6, 1.6, at));
      world.flock.update(dt, time, T, T.moved, hand, h.words, S.knock, wide, hall ? floorY : -1e3, light, (1 - 0.5 * S.lite) * (s.sub ? 0.5 : 1));
    }

    // ---------- lanterns, doors and parasols drifting past; the pointer pushes them away
    world.shade.begin();
    let nearest: Drifter | null = null;
    let nearestAt = 40;
    const span = 44;
    for (const d of world.drifters) {
      let ahead = (((d.t - travel * 0.8) % span) + span) % span;
      if (ahead > span - 5) ahead -= span;
      const a = d.side + Math.sin(time * 0.13 + d.seed * 20) * 0.1;
      T.v.set(Math.cos(a) * d.far, Math.sin(a) * d.far * (wide ? 0.72 : 1.15) - (fallen(travel + ahead) - fallen(travel)) * 0.8, -ahead).add(d.off);
      if (hall) T.v.y = Math.max(T.v.y, floorY + 1.4);
      T.v.x -= cx * 0.5;
      const along = T.v.x * rx + T.v.y * ry + T.v.z * rz;
      T.w.set(T.v.x - rx * along, T.v.y - ry * along, T.v.z - rz * along);
      const miss = T.w.length();
      const room = 1.3 + along * 0.05;
      if (S.knock) {
        const by = T.v.dot(S.knock);
        const off = Math.sqrt(Math.max(0, T.v.lengthSq() - by * by));
        const f = by > 0 ? Math.exp((-off * off) / 9) : 0;
        d.vel.addScaledVector(S.knock, f * 13).addScaledVector(T.right, (d.seed - 0.5) * f * 10);
        d.spin.set((d.seed - 0.5) * 9 * f, (d.seed > 0.5 ? 7 : -7) * f, f * 2);
        d.flare = Math.max(d.flare, 0.35 + f);
        if (by > 0 && by < nearestAt && off < 1.1 + by * 0.03) {
          nearest = d;
          nearestAt = by;
        }
        if (f > 0.25) {
          d.rate += 16 * f;
          d.shut = Math.max(d.shut, 0.5 * f);
        }
      }
      if (along > 0 && miss < room * 1.6 && S.touch > 0.05) {
        const f = (1 - miss / (room * 1.6)) * S.touch;
        d.vel.addScaledVector(T.w.divideScalar(miss || 1), f * 26 * dt);
        d.spin.x += f * (d.seed - 0.5) * 30 * dt;
        d.spin.y += f * (d.seed > 0.5 ? 16 : -16) * dt;
        d.flare = Math.max(d.flare, f);
        d.rate += f * 30 * dt;
      }
      d.vel.addScaledVector(d.off, -5 * dt).multiplyScalar(Math.exp(-1.5 * dt));
      d.off.addScaledVector(d.vel, dt);
      d.spin.multiplyScalar(Math.exp(-0.9 * dt));
      d.flare *= Math.exp(-1.7 * dt);
      const show = smoothstep(span - 5, span - 12, ahead) * (1 - 0.45 * smoothstep(0.6, 1.6, at));
      if (d.kind === PARASOL) {
        // it turns on its stick, faster when touched, and claps shut when struck
        d.rate = damp(d.rate, S.calm ? 0 : 0.8 + d.seed * 0.5, 0.9, dt);
        d.angle += Math.min(d.rate, 22) * dt * (d.seed > 0.5 ? 1 : -1);
        d.shut -= dt;
        d.opening += ((d.shut > 0 ? 0.03 : 1) - d.open) * 150 * dt - d.opening * 13 * dt;
        d.open = clamp(d.open + d.opening * dt, 0, 1.12);
        T.w.copy(d.hang).add(T.back.set(Math.sin(time * 0.6 + d.seed * 30) * 0.16 - d.vel.x * 0.05, 0, Math.cos(time * 0.5 + d.seed * 20) * 0.16 - d.vel.z * 0.05)).normalize();
        T.q.setFromUnitVectors(T.ray.set(0, 1, 0), T.w).multiply(T.q2.setFromAxisAngle(T.ray, d.angle));
        T.v.y += Math.sin(time * 0.37 + d.seed * 12) * 0.9;
        world.shade.add(T.v.x, T.v.y, T.v.z, wide ? 1 : 0.8, T.q, d.open, (0.75 + d.flare * 1.4) * show * lampLit(ahead, d.seed), d.hue, 0);
        continue;
      }
      if (d.kind === world.lantern) {
        // hangs from a long cord and swings under it
        T.w.copy(d.hang).multiplyScalar(4.5).sub(d.off).add(T.up.set(Math.sin(time * 0.9 + d.seed * 30) * 0.3, 0, Math.cos(time * 0.7 + d.seed * 20) * 0.3));
        T.q.setFromUnitVectors(T.ray.set(0, 1, 0), T.w.normalize());
      } else {
        const w = 0.22 + d.seed * 0.25;
        T.q2.setFromAxisAngle(d.hang, w * dt);
        d.turn.premultiply(T.q2);
        const sp = d.spin.length();
        if (sp > 0.001) d.turn.premultiply(T.q2.setFromAxisAngle(T.w.copy(d.spin).divideScalar(sp), sp * dt)).normalize();
        T.q.copy(d.turn);
      }
      put(d.kind, T.v.x, T.v.y, T.v.z, T.q, 0.8, 1, 1, (0.85 + d.flare * 2.2) * show * lampLit(ahead, d.seed), d.hue, 0.45);
    }

    // a lantern that is hit burns in the next colour
    if (nearest) {
      const hit: Drifter = nearest;
      if (hit.kind === world.lantern) hit.hue = (hit.hue + 1) % 3;
      hit.flare = 2;
    }
    S.knock = null;
    world.shade.end();

    // ---------- the great floor
    const floor = world.floor;
    floor.mesh.visible = hall;
    if (hall) {
      T.q.identity();
      // two rows of lamps lead to the stairs, and a railing keeps people from the drop
      for (let i = 0; i < 8; i++) {
        const row = i >> 1;
        if (!wide && row > 2) {
          floor.lamps[i].w = 0;
          continue;
        }
        const x = (i % 2 ? 3.7 : -3.7) - cx;
        const z = (wide ? -7.2 : -11.8) - row * 4.5 - cz;
        const lamp = lampLit(Math.hypot(x, z), 0) * (1 + 0.06 * Math.sin(time * 9 + i * 7)) * (1 + floor.near(x, z) * 1.2);
        const y = floorY + floor.height(x, z, -cx, -cz);
        floor.lamps[i].set(x, y + 0.95, z, lamp);
        put(world.stand, x, y, z, T.q, 1, 1.15, 1, lamp, 0, 0.45);
      }
      const rails = wide ? 4 : 3;
      for (let i = -rails; i <= rails; i++) {
        if (!i) continue;
        const x = i * 3.6 - cx;
        const z = -EDGE + 0.35 - cz;
        put(world.railing, x, floorY + floor.height(x, z + 1, -cx, -cz), z, T.q, 1.9, 1, 1, 0.6, 0);
      }
      u.uFloor.value = floorY;
      T.w.set(rx, ry, rz);
      const reachFloor = ry < -0.05 ? floorY / ry : -1;
      const hit = reachFloor > 0 && reachFloor < 40 && S.touch > 0.3 ? T.w.multiplyScalar(reachFloor) : null;
      floor.update(-cx, floorY, -cz, dt, time, S.lit, hit, S.waves, T.back.set(cx, cy, cz), S.calm, wide);
      // the sword's two ends, where they stand in the castle
      const place = (v: THREE.Vector3, x: number, y: number) => v.set(((x / (tan * aspect) - sx) * D) / lx, ((y / tan - sy) * D) / ly, -D);
      const len = wide ? 1.5 : 1;
      place(floor.blade[0], flame.at.x - 0.35 * len, flame.at.y - 0.42 * len);
      place(floor.blade[1], flame.at.x + 0.95 * len, flame.at.y + 1.13 * len);
    }

    for (const kind of world.batches)
      for (const b of kind) {
        (b.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount = b.n;
        b.mesh.visible = b.n > 0;
        if (!b.n) continue;
        b.buffer.clearUpdateRanges();
        b.buffer.addUpdateRange(0, b.n * 12);
        b.buffer.needsUpdate = true;
      }
    // polish blurs what it carries: a phone draws the reflection every other frame, a tired one every third
    if (hall && S.frame % (s.lite ? 3 : wide ? 1 : 2) === 0) {
      const mw = Math.round(width * (wide ? 0.4 : 0.46));
      const mh = Math.round(height * (wide ? 0.32 : 0.26));
      if (floor.mirror.width !== mw || floor.mirror.height !== mh) floor.mirror.setSize(mw, mh);
      let top = 1;
      if (Math.abs(roll) < 0.5) {
        top = 0;
        for (const x of [-16.2, 16.2]) {
          T.v.set(x - cx, floorY + 0.6, -EDGE - cz).applyMatrix3(u.uEye.value);
          top = T.v.z < -1 ? Math.max(top, ((T.v.y * ly) / -T.v.z + sy) * 0.5 + 0.56) : 1;
          if (top >= 1) break;
        }
      }
      floor.mirror.scissorTest = true;
      floor.mirror.scissor.set(0, 0, mw, Math.ceil(mh * clamp(top, 0.05, 1)));
      gl.getClearColor(T.clearTo);
      gl.setClearColor(0x02040c);
      gl.setRenderTarget(floor.mirror);
      gl.clear();
      gl.render(world.mirrored, state.camera);
      gl.setRenderTarget(null);
      gl.setClearColor(T.clearTo);
    }
  });

  const clear = useMemo(() => {
    // nothing in the castle may cover the sword
    const g = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(9), 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    m.frustumCulled = false;
    m.renderOrder = -4;
    m.onBeforeRender = (renderer) => renderer.clearDepth();
    return m;
  }, []);
  return (
    <>
      <primitive object={world.group} />
      <primitive object={clear} />
    </>
  );
}

/**
 * An endless castle hanging over a bottomless drop. Its rooms glide, turn and lock into new places,
 * a tap strikes it like a drum, dragging turns gravity, and paper doors open near the finger.
 */
export default function Castle() {
  const wide = useThree((s) => s.size.width / s.size.height > 1.1);
  const small = useThree((s) => Math.min(s.size.width, s.size.height) < 700);
  const [kit, setKit] = useState<Kit | null>(null);
  useEffect(() => {
    const stop = new AbortController();
    let got: Kit | null = null;
    loadKit(small, stop.signal).then(
      (k) => {
        if (stop.signal.aborted) return k.dispose();
        setKit((got = k));
      },
      () => {}, // without it the sword and the fire still stand on black
    );
    return () => {
      stop.abort();
      got?.dispose();
    };
  }, [small]);
  return kit ? <World kit={kit} wide={wide} /> : null;
}
