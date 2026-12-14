"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { appState } from "@/lib/state";
import { sceneState, smoothstep } from "./sceneState";

const damp = THREE.MathUtils.damp;
const H = 1.6, B = 0.24, D = 0.16;

function kShapes(): THREE.Shape[] {
  const shapes: THREE.Shape[] = [];
  const W = 1.05;
  const bar = new THREE.Shape();
  bar.moveTo(0, 0); bar.lineTo(B, 0); bar.lineTo(B, H); bar.lineTo(0, H);
  shapes.push(bar);
  const up = new THREE.Shape();
  up.moveTo(B * 0.7, H * 0.5 + B * 0.15);
  up.lineTo(W, H + 0.01);
  up.lineTo(W, H - B * 0.8);
  up.lineTo(B * 0.7, H * 0.5 - B * 0.1);
  shapes.push(up);
  const lo = new THREE.Shape();
  lo.moveTo(B * 0.7, H * 0.5 - B * 0.15);
  lo.lineTo(W, -0.01);
  lo.lineTo(W, B * 0.8);
  lo.lineTo(B * 0.7, H * 0.5 + B * 0.1);
  shapes.push(lo);
  return shapes;
}

function nShapes(): THREE.Shape[] {
  const shapes: THREE.Shape[] = [];
  const W = 1.0;
  const left = new THREE.Shape();
  left.moveTo(0, 0); left.lineTo(B, 0); left.lineTo(B, H); left.lineTo(0, H);
  shapes.push(left);
  const right = new THREE.Shape();
  right.moveTo(W - B, 0); right.lineTo(W, 0); right.lineTo(W, H); right.lineTo(W - B, H);
  shapes.push(right);
  const diag = new THREE.Shape();
  diag.moveTo(0, H); diag.lineTo(B * 1.15, H); diag.lineTo(W, 0); diag.lineTo(W - B * 1.15, 0);
  shapes.push(diag);
  return shapes;
}

function cShape(): THREE.Shape {
  const W = 0.88;
  const s = new THREE.Shape();
  s.moveTo(W, H); s.lineTo(0, H); s.lineTo(0, 0); s.lineTo(W, 0);
  s.lineTo(W, B); s.lineTo(B, B); s.lineTo(B, H - B); s.lineTo(W, H - B);
  s.closePath();
  return s;
}

function crackEmissive() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const x = c.getContext("2d")!;
  x.fillStyle = "#000";
  x.fillRect(0, 0, 512, 512);
  let seed = 77;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 20; i++) {
    let px = rnd() * 512, py = rnd() * 512;
    x.beginPath();
    x.moveTo(px, py);
    const steps = 5 + Math.floor(rnd() * 14);
    for (let j = 0; j < steps; j++) {
      px += (rnd() - 0.5) * 40;
      py += (rnd() - 0.5) * 40;
      x.lineTo(px, py);
    }
    x.strokeStyle = `rgba(255,${30 + (rnd() * 40) | 0},${20 + (rnd() * 30) | 0},${(0.5 + rnd() * 0.5).toFixed(2)})`;
    x.lineWidth = 0.8 + rnd() * 1.5;
    x.stroke();
    x.strokeStyle = "rgba(255,60,40,0.2)";
    x.lineWidth = 4 + rnd() * 4;
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export default function KNCEmblem() {
  const group = useRef<THREE.Group>(null);
  const enter = useRef(0);
  const { size } = useThree();

  const { geos, mat, emTex } = useMemo(() => {
    const opts: THREE.ExtrudeGeometryOptions = {
      depth: D, bevelEnabled: true, bevelThickness: 0.025,
      bevelSize: 0.018, bevelSegments: 2, curveSegments: 1,
    };
    const k = kShapes().map(s => new THREE.ExtrudeGeometry(s, opts));
    const n = nShapes().map(s => new THREE.ExtrudeGeometry(s, opts));
    const c = new THREE.ExtrudeGeometry(cShape(), opts);
    const emTex = crackEmissive();
    const mat = new THREE.MeshPhysicalMaterial({
      color: "#5a4e54",
      metalness: 0.95,
      roughness: 0.28,
      clearcoat: 0.8,
      clearcoatRoughness: 0.12,
      emissive: "#ffffff",
      emissiveMap: emTex,
      emissiveIntensity: 2.2,
      envMapIntensity: 2.0,
      flatShading: true,
    });
    return { geos: { k, n, c }, mat, emTex };
  }, []);

  useEffect(() => () => {
    geos.k.forEach(g => g.dispose());
    geos.n.forEach(g => g.dispose());
    geos.c.dispose();
    mat.dispose();
    emTex.dispose();
  }, [geos, mat, emTex]);

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const s = sceneState;
    enter.current = damp(enter.current, appState.ready ? 1 : 0, 2.2, dt);
    const fade = 1 - smoothstep(0.08, 0.35, s.h);
    const vis = enter.current * fade;
    const mobile = size.width < 768;
    const baseScale = mobile ? 0.6 : 1.05;
    const sc = vis * baseScale;
    g.scale.setScalar(Math.max(sc, 0.0001));
    g.visible = sc > 0.01;
    const t = state.clock.elapsedTime;
    g.rotation.y = damp(g.rotation.y, state.pointer.x * 0.18 + Math.sin(t * 0.3) * 0.03, 3, dt);
    g.rotation.x = damp(g.rotation.x, -state.pointer.y * 0.12, 3, dt);
    const drift = s.h * 2.5;
    g.position.y = damp(g.position.y, 0.4 - drift, 4, dt);
    g.position.z = damp(g.position.z, -D / 2 - drift * 1.5, 4, dt);
    mat.emissiveIntensity = 2.2 + s.pulse * 4;
  });

  const kW = 1.05, nW = 1.0, cW = 0.88, gap = 0.18;
  const totalW = kW + gap + nW + gap + cW;
  const kX = -totalW / 2;
  const nX = kX + kW + gap;
  const cX = nX + nW + gap;
  const yOff = -H / 2;

  return (
    <group ref={group} position={[0, 0.4, -D / 2]}>
      <group position={[kX, yOff, 0]}>
        {geos.k.map((g, i) => <mesh key={`k${i}`} geometry={g} material={mat} />)}
      </group>
      <group position={[nX, yOff, 0]}>
        {geos.n.map((g, i) => <mesh key={`n${i}`} geometry={g} material={mat} />)}
      </group>
      <group position={[cX, yOff, 0]}>
        <mesh geometry={geos.c} material={mat} />
      </group>
      <pointLight position={[0, 0, 1.5]} color="#ff2030" intensity={4} distance={5} decay={2} />
    </group>
  );
}
