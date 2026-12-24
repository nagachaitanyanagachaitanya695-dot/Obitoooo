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
        uniforms: { uTime: { value: 0 }, uIntensity: { value: 0.15 }, uCenter: { value: new THREE.Vector2() } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);

  useFrame((state, dt) => {
    const s = sceneState;
    const u = material.uniforms;
    time.current += dt * (1 + s.suck * 4 + s.pulse * 6);
    u.uTime.value = time.current;
    const c = u.uCenter.value as THREE.Vector2;
    c.set(THREE.MathUtils.damp(c.x, state.pointer.x * 0.8, 2, dt), THREE.MathUtils.damp(c.y, state.pointer.y * 0.8, 2, dt));
    const target = (0.18 + s.suck * 0.6 + s.outro * 0.03 + s.pulse * 0.3) * (1 - s.workVis * 0.5) * (1 - s.shape * 0.65);
    u.uIntensity.value = THREE.MathUtils.damp(u.uIntensity.value, target, 4, dt);
  });

  return (
    <mesh position={[0, vh * 0.15, -6]} scale={55} material={material}>
      <planeGeometry />
    </mesh>
  );
}
