"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { sceneState } from "./sceneState";
import { hexFragment, hexVertex, liquidFragment, liquidVertex, silkFragment, silkVertex } from "./backdropShaders";

/**
 * Backgrounds for the 3D scene. All three follow the scroll, the pointer and taps,
 * and step back while there is text to read.
 */

const damp = THREE.MathUtils.damp;

const shared = () => ({
  uTime: { value: 0 },
  uLevel: { value: 0 },
  uScroll: { value: 0 },
  uSuck: { value: 0 },
  uPulse: { value: 0 },
  uAspect: { value: 1 },
  uPointer: { value: new THREE.Vector2() },
});
type Shared = ReturnType<typeof shared>;

/** Keeps the shared uniforms in step with the page. */
function useSceneUniforms(u: Shared) {
  const time = useRef(0);
  useFrame((state, dt) => {
    const s = sceneState;
    const d = Math.min(dt, 0.05);
    time.current += d * (1 + s.suck * 2.5 + s.pulse * 1.5 + Math.min(Math.abs(s.vel) / 1500, 2));
    u.uTime.value = time.current;
    u.uScroll.value = damp(u.uScroll.value, s.h, 4, d);
    u.uSuck.value = s.suck;
    u.uPulse.value = s.pulse;
    u.uAspect.value = state.size.width / state.size.height;
    u.uPointer.value.set(damp(u.uPointer.value.x, state.pointer.x, 2.5, d), damp(u.uPointer.value.y, state.pointer.y, 2.5, d));
    const level = (1 + s.suck * 0.35) * (1 - s.shape * 0.55) * (1 - s.workVis * 0.5);
    u.uLevel.value = damp(u.uLevel.value, level, 3, d);
  });
}

/** 1. Black liquid metal under red and ember studio lights. */
export function LiquidMetal() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: liquidVertex,
        fragmentShader: liquidFragment,
        uniforms: shared(),
        depthTest: false,
        depthWrite: false,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  useSceneUniforms(material.uniforms as Shared);
  return (
    <mesh frustumCulled={false} renderOrder={-10} material={material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}

const SHEETS = [
  { y: 0.5, z: -3.2, seed: 0, tilt: 0.32, size: 1 },
  { y: -0.5, z: -4.4, seed: 2.4, tilt: -0.24, size: 1.25 },
  { y: 0.2, z: -6, seed: 5.1, tilt: 0.12, size: 1.7 },
];

/** 2. Sheets of light woven from hundreds of fine threads. */
export function SilkLight() {
  const uniforms = useMemo(shared, []);
  const geometry = useMemo(() => new THREE.PlaneGeometry(1, 1, 220, 48), []);
  const materials = useMemo(
    () =>
      SHEETS.map(
        (l) =>
          new THREE.ShaderMaterial({
            vertexShader: silkVertex,
            fragmentShader: silkFragment,
            uniforms: { ...uniforms, uSeed: { value: l.seed } },
            transparent: true,
            depthWrite: false,
            depthTest: false,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
          }),
      ),
    [uniforms],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      materials.forEach((m) => m.dispose());
    },
    [geometry, materials],
  );
  useSceneUniforms(uniforms);
  return (
    <>
      {SHEETS.map((l, i) => (
        <mesh
          key={l.seed}
          geometry={geometry}
          material={materials[i]}
          position={[0, l.y, l.z]}
          rotation={[0, 0, l.tilt]}
          scale={[l.size, l.size, 1]}
          renderOrder={-10 + i}
          frustumCulled={false}
        />
      ))}
    </>
  );
}

const COLS = 46;
const ROWS = 34;
const R = 0.3;

/** 3. A living wall of black hexagon pillars with light moving behind them. */
export function HexWall() {
  const uniforms = useMemo(shared, []);
  const mesh = useMemo(() => {
    const geometry = new THREE.CylinderGeometry(R * 0.94, R * 0.94, 3, 6, 1);
    geometry.rotateX(Math.PI / 2); // caps face the camera
    const material = new THREE.ShaderMaterial({ vertexShader: hexVertex, fragmentShader: hexFragment, uniforms });
    const m = new THREE.InstancedMesh(geometry, material, COLS * ROWS);
    const at = new THREE.Matrix4();
    for (let i = 0; i < COLS * ROWS; i++) {
      const c = i % COLS;
      const r = Math.floor(i / COLS);
      at.makeTranslation((c - (COLS - 1) / 2 + (r % 2) * 0.5) * R * Math.sqrt(3), (r - (ROWS - 1) / 2) * R * 1.5, 0);
      m.setMatrixAt(i, at);
    }
    m.frustumCulled = false;
    m.renderOrder = -10;
    return m;
  }, [uniforms]);
  useEffect(
    () => () => {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
      mesh.dispose();
    },
    [mesh],
  );
  useSceneUniforms(uniforms);
  return <primitive object={mesh} position={[0, 0, -7.5]} rotation={[-0.42, 0.18, 0.1]} />;
}
