"use client";

import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { sceneState, smoothstep } from "./sceneState";
import { auraVertex, mistFragment } from "./shaders";

const LAYERS = [
  { z: -3.5, y: -0.6, scale: [22, 9], color: [0.28, 0.006, 0.028], seed: 1.7, speed: 1 },
  { z: -1.2, y: -1.6, scale: [16, 6], color: [0.07, 0.01, 0.015], seed: 5.3, speed: 1.6 },
  { z: 1.8, y: -1.9, scale: [12, 4], color: [0.035, 0.01, 0.016], seed: 9.1, speed: 2.2 },
];

/** Layers of drifting fog for depth — dense in the hero, thinning as you scroll. */
export default function Mist() {
  const mats = useMemo(
    () =>
      LAYERS.map(
        (l) =>
          new THREE.ShaderMaterial({
            vertexShader: auraVertex,
            fragmentShader: mistFragment,
            uniforms: {
              uTime: { value: 0 },
              uOpacity: { value: 0 },
              uColor: { value: new THREE.Vector3(...l.color) },
              uSeed: { value: l.seed },
            },
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          }),
      ),
    [],
  );
  useEffect(() => () => mats.forEach((m) => m.dispose()), [mats]);

  useFrame((state, dt) => {
    const s = sceneState;
    const target = (1 - smoothstep(0.3, 1.1, s.h)) * 1 + s.outro * 0.3;
    mats.forEach((m, i) => {
      m.uniforms.uTime.value = state.clock.elapsedTime * LAYERS[i].speed;
      m.uniforms.uOpacity.value = THREE.MathUtils.damp(m.uniforms.uOpacity.value, target, 3, dt);
    });
  });

  return (
    <group>
      {LAYERS.map((l, i) => (
        <mesh key={i} position={[0, l.y, l.z]} scale={[l.scale[0], l.scale[1], 1]} material={mats[i]}>
          <planeGeometry />
        </mesh>
      ))}
    </group>
  );
}
