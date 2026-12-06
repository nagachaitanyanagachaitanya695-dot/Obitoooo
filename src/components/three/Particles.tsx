"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { sceneState } from "./sceneState";
import { particlesFragment, particlesVertex } from "./shaders";

export default function Particles() {
  const gl = useThree((s) => s.gl);
  const time = useRef(0);

  const geometry = useMemo(() => {
    const count = typeof window !== "undefined" && window.innerWidth < 768 ? 3500 : 8000;
    const radius = new Float32Array(count);
    const angle = new Float32Array(count);
    const height = new Float32Array(count);
    const scale = new Float32Array(count);
    const rand = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const arm = i % 3;
      const r = 1.5 + Math.pow(Math.random(), 1.8) * 10;
      radius[i] = r;
      angle[i] = arm * ((Math.PI * 2) / 3) + r * 0.55 + (Math.random() - 0.5) * 1.1;
      height[i] = (Math.random() + Math.random() - 1) * 0.18 * (1 + r * 0.15);
      scale[i] = 0.4 + Math.random() * 1.2;
      rand[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute("aRadius", new THREE.BufferAttribute(radius, 1));
    g.setAttribute("aAngle", new THREE.BufferAttribute(angle, 1));
    g.setAttribute("aHeight", new THREE.BufferAttribute(height, 1));
    g.setAttribute("aScale", new THREE.BufferAttribute(scale, 1));
    g.setAttribute("aRand", new THREE.BufferAttribute(rand, 1));
    return g;
  }, []);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: particlesVertex,
        fragmentShader: particlesFragment,
        uniforms: {
          uTime: { value: 0 },
          uSuck: { value: 0 },
          uPixelRatio: { value: 1 },
          uSize: { value: 24 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  useEffect(
    () => () => {
      material.dispose();
      geometry.dispose();
    },
    [material, geometry],
  );

  useFrame((_, dt) => {
    const s = sceneState;
    const u = material.uniforms;
    time.current += dt * (1 + s.suck * 6 + Math.min(Math.abs(s.vel) / 800, 4));
    u.uTime.value = time.current;
    u.uSuck.value = s.suck;
    u.uPixelRatio.value = gl.getPixelRatio();
  });

  const vh = 2 * 6 * Math.tan(THREE.MathUtils.degToRad(20));

  return (
    <points
      geometry={geometry}
      material={material}
      position={[0, vh * 0.1, -0.5]}
      rotation={[1.2, 0, 0.25]}
      frustumCulled={false}
    />
  );
}
