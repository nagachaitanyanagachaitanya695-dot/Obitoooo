"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { sceneState, smoothstep } from "./sceneState";

const vertex = /* glsl */ `
  attribute vec4 aSeed;
  uniform float uTime;
  uniform float uScroll;
  uniform float uReach;
  uniform float uPx;
  uniform float uFade;
  varying float vPower;
  varying float vEdge;
  varying float vNear;
  void main() {
    float near = aSeed.w * aSeed.w;
    float z = mix(-6.0, 2.5, near);
    float reach = uReach * (6.0 - z) / 6.0; // as wide as the screen at that depth, whichever way is down
    float t = fract(aSeed.y + uTime * (0.03 + 0.035 * aSeed.z + 0.05 * near) - uScroll * (0.06 + 0.2 * near));
    vec3 p = vec3((aSeed.x * 2.0 - 1.0) * reach, (1.0 - 2.0 * t) * reach, z);
    p.x += sin(uTime * (0.35 + 0.6 * aSeed.z) + aSeed.x * 40.0) * (0.12 + 0.2 * near);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = max(2.0, uPx * (0.022 + 0.05 * aSeed.z * aSeed.z) / -mv.z);
    vPower = uFade * mix(0.72, 1.0, aSeed.z) * smoothstep(0.0, 0.08, t) * smoothstep(1.0, 0.92, t);
    vEdge = mix(0.35, 0.05, near); // close flakes are out of focus
    vNear = near;
    gl_Position = projectionMatrix * mv;
  }
`;
const fragment = /* glsl */ `
  varying float vPower;
  varying float vEdge;
  varying float vNear;
  void main() {
    float a = smoothstep(1.0, vEdge, length(gl_PointCoord - 0.5) * 2.0) * vPower;
    if (a < 0.02) discard;
    gl_FragColor = vec4(mix(vec3(0.62, 0.74, 1.0), vec3(1.0), 0.35 + 0.65 * vNear), a);
  }
`;

const seeds = (n: number) => new Float32Array(n * 4).map(() => Math.random());

/** Snow in the castle, for New Year. It falls the way the castle's gravity points: turn that by dragging, and the snow turns with it. */
export default function Snowfall() {
  const flakes = useRef<THREE.Points>(null);
  const time = useRef(0);
  const { geometry, material } = useMemo(() => {
    const n = window.innerWidth < 768 ? 230 : 420;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds(n), 4));
    const material = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: { value: 0 }, uScroll: { value: 0 }, uReach: { value: 3 }, uPx: { value: 900 }, uFade: { value: 0 } },
    });
    return { geometry, material };
  }, []);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  useFrame(({ size }, dt) => {
    const s = sceneState;
    const sheet = flakes.current;
    if (!sheet) return;
    const u = (sheet.material as THREE.ShaderMaterial).uniforms;
    time.current += Math.min(dt, 0.05);
    u.uTime.value = time.current;
    u.uScroll.value = s.h;
    u.uReach.value = 2.18 * Math.hypot(1, size.width / size.height) * 1.12;
    u.uPx.value = size.height * s.px * 1.37;
    u.uFade.value = 1 - 0.72 * smoothstep(0.35, 1.05, s.h); // heavy on the first screen, a few flakes behind the text
    sheet.rotation.z = -s.turned;
  });
  return <points ref={flakes} geometry={geometry} material={material} frustumCulled={false} renderOrder={6} />;
}
