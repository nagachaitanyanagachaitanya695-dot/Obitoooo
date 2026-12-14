"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { appState } from "@/lib/state";
import { sceneState, smoothstep } from "./sceneState";

const damp = THREE.MathUtils.damp;

function createGateGeometry(): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const positions: number[] = [];
  const box = (cx: number, cy: number, cz: number, w: number, h: number, d: number) => {
    const hw = w / 2, hh = h / 2, hd = d / 2;
    const x0 = cx - hw, x1 = cx + hw, y0 = cy - hh, y1 = cy + hh, z0 = cz - hd, z1 = cz + hd;
    const v = [
      x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y0, z1, x1, y1, z1, x0, y1, z1,
      x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y0, z0, x0, y1, z0, x1, y1, z0,
      x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y0, z0, x0, y1, z1, x0, y1, z0,
      x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y0, z1, x1, y1, z0, x1, y1, z1,
      x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z1, x1, y1, z0, x0, y1, z0,
      x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z0, x1, y0, z1, x0, y0, z1,
    ];
    positions.push(...v);
  };
  // Left pillar
  box(-0.5, 0.6, 0, 0.09, 1.5, 0.09);
  // Right pillar
  box(0.5, 0.6, 0, 0.09, 1.5, 0.09);
  // Top crossbar (kasagi) with slight upward curve at ends
  box(0, 1.35, 0, 1.4, 0.07, 0.11);
  // Lower crossbar (nuki)
  box(0, 1.05, 0, 1.15, 0.045, 0.07);
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.computeVertexNormals();
  return g;
}

export default function ToriiGates() {
  const group = useRef<THREE.Group>(null);
  const enter = useRef(0);
  const { size } = useThree();

  const { geo, mat } = useMemo(() => {
    const geo = createGateGeometry();
    const mat = new THREE.MeshStandardMaterial({
      color: "#1a0a0e",
      metalness: 0.6,
      roughness: 0.5,
      emissive: "#ff2030",
      emissiveIntensity: 0.12,
    });
    return { geo, mat };
  }, []);

  useEffect(() => () => { geo.dispose(); mat.dispose(); }, [geo, mat]);

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    enter.current = damp(enter.current, appState.ready ? 1 : 0, 1.2, dt);
    const fade = 1 - smoothstep(0.15, 0.5, sceneState.h);
    const vis = enter.current * fade;
    g.visible = vis > 0.01;
    for (const child of g.children) {
      (child as THREE.Mesh).material = mat;
      child.scale.setScalar(Math.max(vis, 0.001));
    }
  });

  const vh = 2 * 6 * Math.tan(THREE.MathUtils.degToRad(20));
  const vw = vh * (size.width / size.height);
  const mobile = vw < 5;

  if (mobile) return null;

  return (
    <group ref={group}>
      <mesh geometry={geo} material={mat} position={[-vw * 0.4, -vh * 0.18, -7]} scale={2.2} />
      <mesh geometry={geo} material={mat} position={[vw * 0.38, -vh * 0.22, -8]} scale={1.7} />
      <mesh geometry={geo} material={mat} position={[-vw * 0.22, -vh * 0.32, -10]} scale={1.3} />
    </group>
  );
}
