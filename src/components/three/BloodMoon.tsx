"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { appState } from "@/lib/state";
import { sceneState, smoothstep } from "./sceneState";
import { auraVertex } from "./shaders";

const damp = THREE.MathUtils.damp;

const moonGlowFrag = /* glsl */ `
  varying vec2 vUv;
  uniform float uOpacity;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    // Solid core + soft glow
    float core = 1.0 - smoothstep(0.28, 0.34, d);
    float glow = pow(1.0 - smoothstep(0.0, 1.0, d), 1.8);
    float a = (core * 0.9 + glow * 0.5) * uOpacity;
    vec3 col = mix(vec3(1.8, 0.08, 0.1), vec3(2.4, 0.3, 0.12), core);
    // Surface detail: faint crater-like noise
    float n = fract(sin(dot(vUv * 8.0, vec2(12.9898, 78.233))) * 43758.5453);
    col *= 0.85 + n * 0.15 * core;
    gl_FragColor = vec4(col * a, 1.0);
  }
`;

export default function BloodMoon() {
  const mesh = useRef<THREE.Mesh>(null);
  const enter = useRef(0);
  const { size } = useThree();

  const mat = useMemo(() => {
    const m = new THREE.ShaderMaterial({
      vertexShader: auraVertex,
      fragmentShader: moonGlowFrag,
      uniforms: { uOpacity: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return m;
  }, []);

  useFrame((state, dt) => {
    const m = mesh.current;
    if (!m) return;
    enter.current = damp(enter.current, appState.ready ? 1 : 0, 1.5, dt);
    const fade = 1 - smoothstep(0.2, 0.6, sceneState.h);
    const vis = enter.current * fade;
    const t = state.clock.elapsedTime;
    const pulse = 1 + Math.sin(t * 0.4) * 0.06;
    m.scale.setScalar(vis * pulse);
    mat.uniforms.uOpacity.value = vis;
  });

  const vh = 2 * 6 * Math.tan(THREE.MathUtils.degToRad(20));
  const vw = vh * (size.width / size.height);
  const mobile = vw < 5;

  return (
    <mesh
      ref={mesh}
      position={[mobile ? -vw * 0.28 : -vw * 0.3, vh * 0.32, -10]}
      scale={0.001}
      material={mat}
    >
      <planeGeometry args={[mobile ? 3.5 : 5, mobile ? 3.5 : 5]} />
    </mesh>
  );
}
