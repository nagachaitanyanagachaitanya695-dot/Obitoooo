"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { appState } from "@/lib/state";
import { sceneState, smoothstep } from "./sceneState";
import { buildGadget, level, type Part } from "./gadgetParts";
import { drawLcd, PROGRAMS } from "./gadgetScreen";
import { matFragment, matVertex } from "./gadgetShaders";

const { damp, lerp, degToRad, clamp } = THREE.MathUtils;

/** How the parts are arranged in each homepage section. `side` moves the gadget on wide screens. */
type Mode = "whole" | "open" | "float" | "ring";
const STAGES: { selector: string; mode: Mode; side: number; level: number }[] = [
  { selector: "#top", mode: "whole", side: 0.43, level: 1 },
  { selector: "#manifesto", mode: "float", side: 0, level: 0.9 },
  { selector: "#work", mode: "float", side: 0, level: 0.5 },
  { selector: "#projects", mode: "float", side: 0, level: 0.6 },
  { selector: "#services", mode: "open", side: 0.1, level: 0.62 },
  { selector: "#shop", mode: "float", side: 0, level: 0.65 },
  { selector: "#ads", mode: "float", side: 0, level: 0.6 },
  { selector: "#about", mode: "whole", side: 0.5, level: 0.65 },
  { selector: "#process", mode: "float", side: 0, level: 0.6 },
  { selector: "#pricing", mode: "float", side: 0, level: 0.6 },
  { selector: "#book", mode: "open", side: -0.5, level: 0.55 },
  { selector: "#faq", mode: "float", side: 0, level: 0.6 },
  { selector: "#terminal", mode: "float", side: 0, level: 0.6 },
  { selector: "#contact", mode: "ring", side: 0, level: 0.95 },
];
const measure = () =>
  STAGES.map((s) => {
    const el = document.querySelector(s.selector);
    return el ? el.getBoundingClientRect().top + window.scrollY : NaN;
  });

// phones: words cover the whole width, so below the hero the parts stay at the edges
const PHONE = STAGES.map((s, i) => (i === 0 || s.mode === "ring" ? s : { ...s, mode: "float" as Mode }));

const MAT_Z = -7;
const HALF_TAN = Math.tan(degToRad(20));
/** Page controls keep their taps and drags. */
const CONTROLS = "a,button,input,textarea,select,label,summary,form,video,iframe,dialog,[role=button],[role=dialog]";

type Body = {
  part: Part;
  p: THREE.Vector3;
  v: THREE.Vector3;
  q: THREE.Quaternion;
  w: THREE.Vector3; // spin
  size: number;
  push: number;
  flash: number;
  seed: number;
};

const hash = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

// scratch objects, reused every frame
const goal = new THREE.Vector3();
const goalB = new THREE.Vector3();
const goalQ = new THREE.Quaternion();
const deviceQ = new THREE.Quaternion();
const openQ = new THREE.Quaternion();
const turn = new THREE.Quaternion();
const euler = new THREE.Euler();
const diff = new THREE.Vector3();
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1));

/**
 * A see-through pocket gadget. It can be spun, tapped and played with; the katana's slash knocks it
 * apart, and its parts then drift through the page where they can be grabbed and thrown.
 */
export default function Gadget() {
  const camera = useThree((s) => s.camera);
  const gadget = useMemo(() => buildGadget(), []);
  useEffect(() => () => gadget.dispose(), [gadget]);

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: matVertex,
        fragmentShader: matFragment,
        depthWrite: false,
        uniforms: {
          uTouch: { value: new THREE.Vector3() },
          uTap: { value: new THREE.Vector3() },
          uGlowAt: { value: new THREE.Vector2() },
          uLevel: { value: 0 },
          uScroll: { value: 0 },
        },
      }),
    [],
  );
  useEffect(() => () => mat.dispose(), [mat]);

  const sim = useRef<{
    bodies: Body[];
    tops: number[];
    age: number;
    at: number;
    lock: number; // 1 = parts sit exactly in place, 0 = free to move
    apart: number; // seconds left before the parts pull back together
    slashed: boolean;
    yaw: number;
    pitch: number;
    yawV: number;
    pitchV: number;
    program: number;
    programTime: number;
    lcdAge: number;
    energy: number;
    touch: number;
    calm: boolean;
  } | null>(null);
  const hand = useRef({
    down: false,
    dragging: false,
    part: -1, // part being held, -1 for none
    hover: -1,
    startX: 0,
    startY: 0,
    x: 0,
    y: 0,
    at: 0,
    z: 0,
    world: new THREE.Vector3(),
    tapped: null as null | { x: number; y: number; part: number },
  });

  useEffect(() => {
    sim.current = {
      bodies: gadget.parts.map((part, i) => ({
        part,
        p: new THREE.Vector3((hash(i) - 0.5) * 8, (hash(i + 9) - 0.5) * 8, -3 - hash(i + 5) * 3),
        v: new THREE.Vector3(),
        q: new THREE.Quaternion().setFromEuler(new THREE.Euler(hash(i + 1) * 6, hash(i + 2) * 6, 0)),
        w: new THREE.Vector3(hash(i + 3) - 0.5, hash(i + 4) - 0.5, hash(i + 6) - 0.5),
        size: 0.01,
        push: 0,
        flash: 0,
        seed: i * 3.17 + 1,
      })),
      tops: [],
      age: Infinity,
      at: 0,
      lock: 0,
      apart: 0,
      slashed: false,
      yaw: 0,
      pitch: 0,
      yawV: 0,
      pitchV: 0,
      program: 0,
      programTime: 0,
      lcdAge: 1,
      energy: 0,
      touch: 0,
      calm: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    };
  }, [gadget]);

  // ---------- hands
  useEffect(() => {
    const h = hand.current;
    const objects = gadget.parts.map((p) => p.object);
    const pick = (x: number, y: number) => {
      ndc.set((x / window.innerWidth) * 2 - 1, 1 - (y / window.innerHeight) * 2);
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(objects, true)[0];
      if (!hit) return -1;
      h.z = hit.point.z;
      let o: THREE.Object3D | null = hit.object;
      while (o && o.userData.part === undefined) o = o.parent;
      return (o?.userData.part as number | undefined) ?? -1;
    };
    const free = (e: PointerEvent) => !(e.target instanceof Element && e.target.closest(CONTROLS));
    const root = document.documentElement;
    let checked = 0;

    const down = (e: PointerEvent) => {
      if (e.button !== 0 || !e.isPrimary || !free(e)) return;
      h.part = pick(e.clientX, e.clientY);
      h.down = true;
      h.dragging = false;
      h.startX = h.x = e.clientX;
      h.startY = h.y = e.clientY;
      h.at = e.timeStamp;
    };
    const move = (e: PointerEvent) => {
      const s = sim.current;
      if (!s) return;
      s.touch = 1.2;
      s.energy = Math.min(1, s.energy + (Math.abs(e.movementX) + Math.abs(e.movementY)) * 0.004);
      if (h.down && h.part >= 0) {
        if (!h.dragging && Math.hypot(e.clientX - h.startX, e.clientY - h.startY) > 7) {
          h.dragging = true;
          root.classList.add("holding");
        }
        if (h.dragging && s.lock > 0.5) {
          s.yawV = (e.clientX - h.x) * 0.55;
          s.pitchV = (e.clientY - h.y) * 0.4;
          s.yaw += (e.clientX - h.x) * 0.0095;
          s.pitch += (e.clientY - h.y) * 0.007;
        }
      } else if (e.pointerType === "mouse" && e.timeStamp - checked > 60) {
        checked = e.timeStamp;
        h.hover = free(e) ? pick(e.clientX, e.clientY) : -1;
        root.classList.toggle("can-hold", h.hover >= 0);
      }
      h.x = e.clientX;
      h.y = e.clientY;
    };
    const up = (e: PointerEvent) => {
      if (!h.down) return;
      if (!h.dragging && e.type === "pointerup" && e.timeStamp - h.at < 450) {
        h.tapped = { x: e.clientX, y: e.clientY, part: h.part };
      }
      h.down = h.dragging = false;
      h.part = -1;
      root.classList.remove("holding");
    };
    // dragging a part with the mouse must not select the text in front of it
    const select = (e: Event) => {
      if (h.down && h.part >= 0) e.preventDefault();
    };
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    window.addEventListener("pointercancel", up, { passive: true });
    document.addEventListener("selectstart", select);
    // up and down scrolls as always; sideways drags come to the gadget
    const before = document.body.style.touchAction;
    document.body.style.touchAction = "pan-y pinch-zoom";
    return () => {
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      document.removeEventListener("selectstart", select);
      document.body.style.touchAction = before;
      root.classList.remove("holding", "can-hold");
    };
  }, [gadget, camera]);

  useFrame((state, delta) => {
    const S = sim.current;
    if (!S) return;
    const h = hand.current;
    const s = sceneState;
    const dt = Math.min(delta, 0.033);
    const t = state.clock.elapsedTime;
    const vh = window.innerHeight;
    const aspect = state.size.width / state.size.height;
    const wide = aspect > 1.1;
    const n = S.bodies.length;

    // ---------- which arrangement
    let target = 0;
    if (s.sub) target = 1;
    else {
      if (++S.age > 40) {
        S.tops = measure();
        S.age = 0;
      }
      const centre = s.y + vh / 2;
      for (let i = 1; i < STAGES.length; i++) {
        const from = S.tops[i] - (i === 1 ? 0.3 : 0) * vh;
        target += smoothstep(from, from + 0.55 * vh, centre);
      }
    }
    S.at = damp(S.at, target, 7, Math.min(delta, 0.2));
    if (Math.abs(S.at - target) < 0.002) S.at = target;
    const i0 = Math.min(Math.floor(S.at), STAGES.length - 1);
    const stages = wide ? STAGES : PHONE;
    const A = stages[i0];
    const B = stages[Math.min(i0 + 1, stages.length - 1)];
    const mix = S.at - i0;
    const near = mix < 0.5 ? A : B;
    s.shape = i0 === 0 ? mix : 1;

    const blast = (power: number, x: number, y: number, z: number) => {
      if (S.calm) return;
      S.lock = 0;
      for (const b of S.bodies) {
        diff.set(b.p.x - x, b.p.y - y, (b.p.z - z) * 0.6);
        const d = Math.max(diff.length(), 0.25);
        b.v.addScaledVector(diff.divideScalar(d), power * (0.6 + hash(b.seed + t) * 0.8));
        b.w.set(hash(b.seed + 1 + t) - 0.5, hash(b.seed + 2 + t) - 0.5, hash(b.seed + 3 + t) - 0.5).multiplyScalar(power * 2.2);
        b.flash = 1;
      }
    };

    // the sword's swing is what breaks it open
    const cut = i0 > 0 || mix > 0.06;
    if (cut && !S.slashed && !s.sub && S.lock > 0.5) blast(3.4, S.bodies[0].p.x - 0.4, S.bodies[0].p.y - 0.4, S.bodies[0].p.z);
    S.slashed = cut;

    // ---------- the assembled gadget: turned by hand, swings back to face you
    const holding = h.down && h.dragging && h.part >= 0;
    if (!holding || S.lock < 0.5) {
      S.yaw += S.yawV * dt;
      S.pitch += S.pitchV * dt;
      S.yawV = damp(S.yawV, 0, 1.8, dt);
      S.pitchV = damp(S.pitchV, 0, 3, dt);
      if (Math.abs(S.yawV) < 1.2) {
        const face = Math.round(S.yaw / (Math.PI * 2)) * Math.PI * 2;
        S.yaw = damp(S.yaw, face, 1.6, dt);
      }
      S.pitch = damp(S.pitch, 0, 1.6, dt);
    }
    S.pitch = clamp(S.pitch, -1.1, 1.1);
    const idle = S.calm ? 0 : 1;
    const px = state.pointer.x;
    const py = state.pointer.y;
    euler.set(0.1 - py * 0.16 + S.pitch, -0.42 + px * 0.28 + S.yaw + Math.sin(t * 0.6) * 0.09 * idle, 0.13 + Math.sin(t * 0.43) * 0.02 * idle);
    deviceQ.setFromEuler(euler);
    euler.set(0.32 - py * 0.12, -0.95 + px * 0.25 + Math.sin(t * 0.35) * 0.12 * idle, 0.2);
    openQ.setFromEuler(euler);

    const Z = -1.7;
    const halfH = (6 - Z) * HALF_TAN;
    const halfW = halfH * aspect;
    const size = wide ? 1.06 : 0.74;
    const sideOf = (st: (typeof STAGES)[number]) => (wide ? st.side * halfW : 0);
    const bob = Math.sin(t * 0.9) * 0.06 * idle;

    /** Where part `i` belongs in an arrangement. Fills `out`, returns its size. */
    const place = (st: (typeof STAGES)[number], k: number, i: number, b: Body, out: THREE.Vector3) => {
      if (st.mode === "whole") {
        out.copy(b.part.home);
        out.z -= b.push * 0.09;
        out.applyQuaternion(deviceQ).multiplyScalar(size);
        out.x += sideOf(st);
        out.y += (wide ? 0.12 : -0.22) + bob;
        out.z += Z;
        return size;
      }
      if (st.mode === "open") {
        const r = wide ? 0.82 : 0.6;
        out.copy(b.part.open).applyQuaternion(openQ).multiplyScalar(r);
        out.x += sideOf(st);
        out.y += bob;
        out.z += Z - 1;
        return r;
      }
      if (st.mode === "ring") {
        const a = (i / n) * Math.PI * 2 + t * 0.16 * idle;
        const r = wide ? 3.1 : 1.55;
        out.set(Math.cos(a) * r, 0.75 + Math.sin(a) * r * (wide ? 0.62 : 1), -2.9 + Math.sin(a * 2) * 0.35);
        return b.part.loose * (wide ? 0.72 : 0.46);
      }
      // floating: around the edges, so the words stay clear; each section has its own places
      const z = -1.2 - hash(b.seed + k * 5.1) * 3.4;
      const hh = (6 - z) * HALF_TAN;
      const hw = hh * aspect;
      const left = (i + k) % 2 ? 1 : -1;
      const spread = 1 + s.workVis * 0.5;
      out.set(
        left * hw * (wide ? 0.6 + hash(b.seed + k * 2.3) * 0.36 : 0.62 + hash(b.seed + k * 2.3) * 0.42) * spread,
        (((i + 0.5) / n) * 2 - 1) * hh * 0.92 * (hash(k + 3) > 0.5 ? 1 : -1),
        z,
      );
      out.x += Math.sin(t * 0.31 + b.seed) * 0.12 * idle;
      out.y += Math.cos(t * 0.37 + b.seed * 2) * 0.14 * idle;
      return b.part.loose * (wide ? 0.8 : 0.52);
    };

    // ---------- taps
    if (h.tapped) {
      const { x, y, part } = h.tapped;
      h.tapped = null;
      const hm = (6 - MAT_Z) * HALF_TAN;
      (mat.uniforms.uTap.value as THREE.Vector3).set(((x / window.innerWidth) * 2 - 1) * hm * aspect, (1 - (y / vh) * 2) * hm, 0.001);
      const b = S.bodies[part];
      if (b) {
        b.flash = 1;
        S.energy = 1;
        if (S.lock > 0.5) {
          if (b.part.press) b.push = 1;
          if (b.part.action === "next") {
            S.program = (S.program + 1) % PROGRAMS;
            S.programTime = 0;
            S.yawV += 0.6;
          } else if (b.part.action === "spin") S.yawV += 11;
          else {
            S.apart = 0.75;
            blast(4.4, b.p.x, b.p.y, b.p.z + 0.4);
          }
        } else {
          // a loose part: kick it away from the finger
          b.v.set((hash(t) - 0.5) * 5, 2.4, -3.2);
          b.w.set(hash(t + 1) * 14 - 7, hash(t + 2) * 14 - 7, 5);
          if (b.part.action === "next") {
            S.program = (S.program + 1) % PROGRAMS;
            S.programTime = 0;
          }
        }
      }
    }
    S.apart = Math.max(0, S.apart - dt);

    // ---------- together or loose
    const settled = near.mode === "whole" && (mix < 0.04 || mix > 0.96) && S.apart <= 0 && !s.sub;
    let far = 0;

    // the held part follows the finger
    const held = holding && S.lock < 0.5 ? h.part : -1;
    if (held >= 0) {
      ndc.set((h.x / window.innerWidth) * 2 - 1, 1 - (h.y / vh) * 2);
      ray.setFromCamera(ndc, camera);
      plane.constant = -clamp(S.bodies[held].p.z, -3.5, -0.8);
      ray.ray.intersectPlane(plane, h.world);
    }

    const loose = near.mode === "float" || near.mode === "ring" || S.apart > 0;
    const stiff = S.apart > 0 ? 3 : near.mode === "whole" ? 60 : near.mode === "open" ? 34 : 11;
    const drag = S.apart > 0 ? 2.2 : near.mode === "whole" ? 11 : near.mode === "open" ? 8 : 3.1;

    for (let i = 0; i < n; i++) {
      const b = S.bodies[i];
      // each part leaves a moment after the one before it
      const m = clamp(mix * 1.5 - (i / n) * 0.5, 0, 1);
      let want = place(A, i0, i, b, goal);
      if (m > 0 && B !== A) {
        const w2 = place(B, i0 + 1, i, b, goalB);
        goal.lerp(goalB, m);
        want = lerp(want, w2, m);
      }
      b.push = damp(b.push, 0, 7, dt);
      b.flash = damp(b.flash, h.hover === i && !h.down ? 0.35 : 0, 4, dt);
      b.size = damp(b.size, want * (appState.ready ? 1 : 0.01) * (held === i ? 1.12 : 1), 5, dt);

      if (held === i) {
        b.v.lerp(diff.copy(h.world).sub(b.p).multiplyScalar(16), 1 - Math.exp(-22 * dt));
        b.flash = Math.max(b.flash, 0.5);
      } else {
        b.v.addScaledVector(diff.copy(goal).sub(b.p), stiff * dt);
        b.v.multiplyScalar(Math.exp(-drag * dt));
        if (loose && !S.calm) b.v.y += clamp(s.vel, -4000, 4000) * 0.0016 * dt * (1 + hash(b.seed)); // scrolling stirs them
      }
      b.p.addScaledVector(b.v, dt);
      far = Math.max(far, goal.distanceToSquared(b.p));

      // turning: in place while assembled, tumbling while loose
      const modeNow = m < 0.5 ? A.mode : B.mode;
      const tumbling = modeNow === "float" || modeNow === "ring" || S.apart > 0;
      if (tumbling) {
        if (held === i) b.w.set(-b.v.y * 0.5, b.v.x * 0.5, 0);
        const speed = b.w.length();
        const rest = S.calm ? 0 : 0.35;
        if (speed > rest) b.w.multiplyScalar(Math.exp(-0.9 * dt));
        if (speed > 0.001) b.q.premultiply(turn.setFromAxisAngle(diff.copy(b.w).divideScalar(speed), speed * dt));
      } else {
        goalQ.copy(modeNow === "whole" ? deviceQ : openQ);
        b.q.slerp(goalQ, 1 - Math.exp(-(modeNow === "whole" ? 11 : 6) * dt));
      }

      const o = b.part.object;
      o.position.copy(b.p);
      o.quaternion.copy(b.q);
      if (S.lock > 0.001) {
        o.position.lerp(goal, S.lock);
        o.quaternion.slerp(deviceQ, S.lock);
        if (S.lock > 0.98) {
          b.p.copy(goal);
          b.q.copy(deviceQ);
          b.v.set(0, 0, 0);
        }
      }
      o.scale.setScalar(Math.max(b.size, 0.001));
      for (const mtl of b.part.materials) mtl.uniforms.uFlash.value = b.flash;
    }

    // loose parts knock into each other
    if (loose && S.apart <= 0) {
      for (let i = 0; i < n; i++) {
        const a = S.bodies[i];
        for (let j = i + 1; j < n; j++) {
          const b = S.bodies[j];
          diff.copy(b.p).sub(a.p);
          const reach = a.part.radius * a.size + b.part.radius * b.size;
          const d2 = diff.lengthSq();
          if (d2 > reach * reach || d2 < 1e-5) continue;
          const d = Math.sqrt(d2);
          diff.divideScalar(d);
          const closing = diff.dot(goalB.copy(a.v).sub(b.v));
          const hit = (reach - d) * 9 * dt + Math.max(0, closing) * 0.8;
          const ma = held === i ? 0 : b.part.radius / (a.part.radius + b.part.radius);
          const mb = held === j ? 0 : 1 - ma;
          a.v.addScaledVector(diff, -hit * ma);
          b.v.addScaledVector(diff, hit * mb);
          if (closing > 0.8) {
            a.flash = Math.max(a.flash, Math.min(1, closing * 0.3));
            b.flash = Math.max(b.flash, Math.min(1, closing * 0.3));
            b.w.add(goalB.set(diff.y, -diff.x, 0.4).multiplyScalar(closing));
          }
        }
      }
    }

    // click back into place once everything is close enough
    if (!settled) S.lock = 0;
    else if (S.lock > 0 || far < 0.02) S.lock = Math.min(1, S.lock + dt * 3.2);

    // ---------- light and the small screen
    const bright = lerp(A.level, B.level, mix) * (1 - s.workVis * 0.45) * (s.sub ? 0.6 : 1);
    level.value = damp(level.value, appState.ready ? bright : 0, 3, dt);
    S.touch = Math.max(0, S.touch - dt);
    S.energy = damp(S.energy, 0, 1.4, dt);
    S.programTime += dt;
    S.lcdAge += dt;
    if (S.lcdAge > 1 / 24) {
      drawLcd(gadget.lcd.getContext("2d")!, S.program, S.programTime, Math.min(S.lcdAge, 0.08), px, S.energy);
      gadget.lcdTexture.needsUpdate = true;
      S.lcdAge = 0;
    }

    const u = mat.uniforms;
    const hm = (6 - MAT_Z) * HALF_TAN;
    const touch = u.uTouch.value as THREE.Vector3;
    touch.set(damp(touch.x, px * hm * aspect, 10, dt), damp(touch.y, py * hm, 10, dt), damp(touch.z, S.touch > 0 ? 1 : 0, 4, dt));
    const tap = u.uTap.value as THREE.Vector3;
    if (tap.z > 0) tap.z = tap.z + dt * 0.9 > 1 ? 0 : tap.z + dt * 0.9;
    const glowAt = u.uGlowAt.value as THREE.Vector2;
    glowAt.set(damp(glowAt.x, near.mode === "float" ? 0 : sideOf(near) * 1.6, 2, dt), 0.4);
    u.uScroll.value = damp(u.uScroll.value, s.h * 0.8, 6, dt);
    u.uLevel.value = level.value;
  });

  return (
    <>
      <mesh position={[0, 0, MAT_Z]} material={mat} frustumCulled={false} renderOrder={-10}>
        <planeGeometry args={[40, 16]} />
      </mesh>
      {gadget.parts.map((p, i) => (
        <primitive key={i} object={p.object} />
      ))}
    </>
  );
}
