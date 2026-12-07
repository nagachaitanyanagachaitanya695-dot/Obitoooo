"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { appState } from "@/lib/state";
import { sceneState } from "./sceneState";

/**
 * Floating obsidian shards + glowing ember crystals that drift through the whole page.
 * They parallax with scroll (nearer = faster), spin harder when you scroll fast and lean
 * towards the pointer. Obsidian picks up the katana's studio environment map for reflections.
 */

const RANGE = 14; // vertical wrap range in world units
const wrap = (v: number) => ((((v + RANGE / 2) % RANGE) + RANGE) % RANGE) - RANGE / 2;

type Shard = { x: number; y: number; z: number; s: number; r: THREE.Euler; spin: THREE.Vector3; par: number; bob: number };

function makeShards(n: number, seed: number, near: boolean): Shard[] {
  let r = seed;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: n }, () => {
    const side = rnd() < 0.5 ? -1 : 1;
    return {
      x: side * (near ? 1.9 + rnd() * 2.6 : 1.2 + rnd() * 6.5),
      y: (rnd() - 0.5) * RANGE,
      z: near ? -0.5 + rnd() * 2.2 : -8 + rnd() * 6,
      s: near ? 0.05 + rnd() * 0.12 : 0.14 + rnd() * 0.42,
      r: new THREE.Euler(rnd() * 6.3, rnd() * 6.3, rnd() * 6.3),
      spin: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(1.4),
      par: near ? 1.3 + rnd() * 0.8 : 0.35 + rnd() * 0.7,
      bob: rnd() * Math.PI * 2,
    };
  });
}

const tmp = new THREE.Object3D();
const damp = THREE.MathUtils.damp;

/** Shared click/tap "shockwave" (pointer NDC + strength that decays every frame). */
const burst = { x: 0, y: 0, power: 0 };

function useShardField(mesh: React.RefObject<THREE.InstancedMesh | null>, shards: Shard[], radius: number) {
  const spin = useRef(0);
  const vis = useRef(0);
  // per-shard physics: offset + velocity (xy) and extra spin from being hit
  const phys = useMemo(() => shards.map(() => ({ ox: 0, oy: 0, vx: 0, vy: 0, kick: 0 })), [shards]);
  useFrame((state, dt) => {
    const m = mesh.current;
    if (!m) return;
    const s = sceneState;
    dt = Math.min(dt, 0.05);
    spin.current += dt * (0.25 + Math.min(Math.abs(s.vel) / 1400, 3.5));
    const target = (appState.ready ? 1 : 0) * (1 - s.workVis * 0.75) * (1 - s.suck * 0.4);
    vis.current = damp(vis.current, target, 2, dt);
    const t = state.clock.elapsedTime;
    const cam = state.camera as THREE.PerspectiveCamera;
    const tanH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const aspect = state.size.width / state.size.height;
    const px = state.pointer.x,
      py = state.pointer.y;
    for (let i = 0; i < shards.length; i++) {
      const d = shards[i];
      const ph = phys[i];
      const baseY = wrap(d.y + s.h * d.par * 3.2 + Math.sin(t * 0.6 + d.bob) * 0.12);
      const baseX = d.x + Math.sin(t * 0.3 + d.bob) * 0.15;
      // where the pointer is, on this shard's depth plane
      const halfH = tanH * Math.max(0.5, cam.position.z - d.z);
      const wx = px * halfH * aspect + cam.position.x,
        wy = py * halfH + cam.position.y;
      const dx = baseX + ph.ox - wx,
        dy = baseY + ph.oy - wy;
      const dist = Math.hypot(dx, dy) + 1e-4;
      if (dist < radius) {
        const f = (1 - dist / radius) ** 2 * 26;
        ph.vx += (dx / dist) * f * dt;
        ph.vy += (dy / dist) * f * dt;
        ph.kick += f * dt * 0.6;
      }
      if (burst.power > 0.01) {
        const bx = burst.x * halfH * aspect + cam.position.x,
          by = burst.y * halfH + cam.position.y;
        const ex = baseX + ph.ox - bx,
          ey = baseY + ph.oy - by;
        const ed = Math.hypot(ex, ey) + 1e-4;
        const f = (burst.power * 9) / (1 + ed * ed * 0.35);
        ph.vx += (ex / ed) * f * dt * 10;
        ph.vy += (ey / ed) * f * dt * 10;
        ph.kick += f * dt * 4;
      }
      // spring back home
      ph.vx += -ph.ox * 7 * dt;
      ph.vy += -ph.oy * 7 * dt;
      const k = Math.exp(-3.2 * dt);
      ph.vx *= k;
      ph.vy *= k;
      ph.ox += ph.vx * dt;
      ph.oy += ph.vy * dt;
      ph.kick *= Math.exp(-1.2 * dt);

      const y = baseY + ph.oy;
      const edge = 1 - Math.pow(Math.min(1, Math.abs(baseY) / (RANGE / 2)), 6);
      const sp = spin.current + ph.kick * 3;
      tmp.position.set(baseX + ph.ox, y, d.z);
      tmp.rotation.set(d.r.x + sp * d.spin.x, d.r.y + sp * d.spin.y, d.r.z + sp * d.spin.z);
      tmp.scale.setScalar(d.s * vis.current * edge * (1 + Math.min(ph.kick, 1) * 0.25));
      tmp.updateMatrix();
      m.setMatrixAt(i, tmp.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
}

export default function Shards() {
  const mobile = useThree((s) => s.size.width < 768);
  const group = useRef<THREE.Group>(null);
  const solid = useRef<THREE.InstancedMesh>(null);
  const glow = useRef<THREE.InstancedMesh>(null);

  const far = useMemo(() => makeShards(mobile ? 14 : 30, 7, false), [mobile]);
  const near = useMemo(() => makeShards(mobile ? 8 : 18, 31, true), [mobile]);

  const { solidGeo, glowGeo, solidMat, glowMat } = useMemo(() => {
    const solidGeo = new THREE.IcosahedronGeometry(1, 0);
    solidGeo.scale(1, 1.6, 0.8); // stretched, crystal-like
    const glowGeo = new THREE.OctahedronGeometry(1, 0);
    glowGeo.scale(0.7, 1.8, 0.7);
    const solidMat = new THREE.MeshPhysicalMaterial({
      color: "#2a0c12",
      metalness: 0.85,
      roughness: 0.14,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      envMapIntensity: 2.6,
      flatShading: true,
    });
    const glowMat = new THREE.MeshBasicMaterial({ toneMapped: false });
    return { solidGeo, glowGeo, solidMat, glowMat };
  }, []);

  // Per-instance HDR colours for the glowing crystals: blood red, ember and the odd hot white.
  const colorRef = (m: THREE.InstancedMesh | null) => {
    glow.current = m;
    if (!m || m.instanceColor) return;
    const c = new THREE.Color();
    for (let i = 0; i < near.length; i++) {
      const k = i % 5;
      if (k === 4) c.setRGB(3.2, 1.5, 0.9);
      else if (k % 2) c.setRGB(3.4, 0.55, 0.15);
      else c.setRGB(3.6, 0.14, 0.22);
      m.setColorAt(i, c);
    }
    m.instanceColor!.needsUpdate = true;
  };

  useShardField(solid, far, 1.6);
  useShardField(glow, near, 0.9);

  // Click / tap anywhere sends a shockwave through the crystals.
  useEffect(() => {
    const on = (e: PointerEvent) => {
      burst.x = (e.clientX / window.innerWidth) * 2 - 1;
      burst.y = -(e.clientY / window.innerHeight) * 2 + 1;
      burst.power = 1;
    };
    window.addEventListener("pointerdown", on);
    return () => window.removeEventListener("pointerdown", on);
  }, []);

  useFrame((state, dt) => {
    burst.power *= Math.exp(-9 * Math.min(dt, 0.05));
    const g = group.current;
    if (!g) return;
    g.rotation.y = damp(g.rotation.y, state.pointer.x * 0.12, 2, dt);
    g.rotation.x = damp(g.rotation.x, -state.pointer.y * 0.08, 2, dt);
  });

  return (
    <group ref={group}>
      <instancedMesh key={`s${far.length}`} ref={solid} args={[solidGeo, solidMat, far.length]} frustumCulled={false} />
      <instancedMesh key={`g${near.length}`} ref={colorRef} args={[glowGeo, glowMat, near.length]} frustumCulled={false} />
    </group>
  );
}
