"use client";

import { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Float,
  MeshDistortMaterial,
  Sparkles,
  Icosahedron,
  Torus,
} from "@react-three/drei";
import * as THREE from "three";

function Blob() {
  const ref = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.getElapsedTime();
    ref.current.rotation.y = t * 0.18;
    ref.current.rotation.z = t * 0.05;
  });

  return (
    <Float speed={1.4} rotationIntensity={0.6} floatIntensity={1.1}>
      <Icosahedron ref={ref} args={[1.35, 12]}>
        <MeshDistortMaterial
          color="#7c5cff"
          emissive="#2a0f55"
          emissiveIntensity={0.5}
          roughness={0.15}
          metalness={0.65}
          distort={0.42}
          speed={1.8}
        />
      </Icosahedron>
    </Float>
  );
}

function Ring({
  radius,
  tube,
  color,
  tilt,
  speed,
}: {
  radius: number;
  tube: number;
  color: string;
  tilt: [number, number, number];
  speed: number;
}) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (ref.current) ref.current.rotation.z = state.clock.getElapsedTime() * speed;
  });
  return (
    <Torus ref={ref} args={[radius, tube, 16, 120]} rotation={tilt}>
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.9}
        roughness={0.3}
        metalness={0.4}
      />
    </Torus>
  );
}

function Rig() {
  useFrame((state) => {
    const { pointer, camera } = state;
    camera.position.x += (pointer.x * 1.6 - camera.position.x) * 0.04;
    camera.position.y += (pointer.y * 1.0 - camera.position.y) * 0.04;
    camera.lookAt(0, 0, 0);
  });
  return null;
}

export default function Scene() {
  const dpr = useMemo<[number, number]>(() => [1, 2], []);
  return (
    <Canvas
      dpr={dpr}
      camera={{ position: [0, 0, 5], fov: 45 }}
      gl={{ antialias: true, alpha: true }}
    >
      <ambientLight intensity={0.4} />
      <pointLight position={[5, 5, 5]} intensity={60} color="#22d3ee" />
      <pointLight position={[-5, -3, 2]} intensity={55} color="#ff4fd8" />
      <pointLight position={[0, 4, -4]} intensity={40} color="#7c5cff" />

      <Blob />
      <Ring radius={2.3} tube={0.015} color="#22d3ee" tilt={[1.3, 0.3, 0]} speed={0.25} />
      <Ring radius={2.7} tube={0.012} color="#ff4fd8" tilt={[0.6, 1.1, 0.4]} speed={-0.18} />

      <Sparkles count={120} scale={9} size={2.4} speed={0.4} color="#ffffff" opacity={0.7} />
      <Rig />
    </Canvas>
  );
}
