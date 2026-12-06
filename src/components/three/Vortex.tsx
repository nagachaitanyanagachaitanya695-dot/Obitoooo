"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { sceneState } from "./sceneState";
import { auraVertex, vortexFragment } from "./shaders";

export default function Vortex() {
  const time = useRef(0);
  const vh = 2 * 6 * Math.tan(THREE.MathUtils.degToRad(20));

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: auraVertex,
        fragmentShader: vortexFragment,
        uniforms: { uTime: { value: 0 }, uIntensity: { value: 0.08 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);

  useFrame((_, dt) => {
    const s = sceneState;
    const u = material.uniforms;
    time.current += dt * (1 + s.suck * 4);
    u.uTime.value = time.current;
    const target = (0.12 + s.suck * 0.6 + s.outro * 0.12) * (1 - s.workVis * 0.5);
    u.uIntensity.value = THREE.MathUtils.damp(u.uIntensity.value, target, 4, dt);
  });

  return (
    <mesh position={[0, vh * 0.2, -6]} scale={40} material={material}>
      <planeGeometry />
    </mesh>
  );
}
