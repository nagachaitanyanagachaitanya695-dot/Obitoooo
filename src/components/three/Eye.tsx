"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { appState } from "@/lib/state";
import { sceneState, smoothstep } from "./sceneState";
import { auraFragment, auraVertex, eyeFragment, eyeVertex } from "./shaders";

const damp = THREE.MathUtils.damp;
const lerp = THREE.MathUtils.lerp;

export default function Eye() {
  const group = useRef<THREE.Group>(null);
  const mesh = useRef<THREE.Mesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const spin = useRef(0);

  // Materials are created here (not via JSX props) so we own the exact uniforms object the GPU reads.
  const eyeMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: eyeVertex,
        fragmentShader: eyeFragment,
        uniforms: {
          uTime: { value: 0 },
          uSpin: { value: 0 },
          uMorph: { value: 0 },
          uReveal: { value: 0 },
          uGlow: { value: 1 },
        },
      }),
    [],
  );
  const auraMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: auraVertex,
        fragmentShader: auraFragment,
        uniforms: { uOpacity: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  useEffect(
    () => () => {
      eyeMat.dispose();
      auraMat.dispose();
    },
    [eyeMat, auraMat],
  );

  useFrame((state, dt) => {
    const g = group.current;
    const m = mesh.current;
    if (!g || !m) return;
    const u = eyeMat.uniforms;
    const s = sceneState;
    const t = state.clock.elapsedTime;
    const vh = 2 * 6 * Math.tan(THREE.MathUtils.degToRad(20)); // view height at z=0
    const vw = vh * (state.size.width / state.size.height);
    const mobile = vw < 5;

    // ---------- shader state
    u.uTime.value = t;
    u.uReveal.value = damp(u.uReveal.value, appState.ready ? 1 : 0, 1.8, dt);
    spin.current += dt * (0.5 + s.suck * 7 + Math.min(Math.abs(s.vel) / 1500, 3) + s.pulse * 12);
    u.uSpin.value = spin.current;
    const morphTarget = (s.h > 0.4 && s.h < 1.15) || s.outro > 0.5 ? 1 : 0;
    u.uMorph.value = damp(u.uMorph.value, morphTarget, 3.5, dt);
    const glowTarget = (s.h < 1 ? 1 : lerp(0.75, 0.4, s.outro)) + s.pulse * 0.5;
    u.uGlow.value = damp(u.uGlow.value, glowTarget, 3, dt);
    auraMat.uniforms.uOpacity.value = u.uReveal.value * u.uGlow.value * (0.75 + Math.sin(t * 1.6) * 0.08);

    // ---------- choreography: hero → sucked into vortex → reappears at the edge → returns for contact
    const hero = { x: 0, y: vh * 0.1, z: 0, s: mobile ? 0.68 : 0.95 };
    const side = mobile
      ? { x: vw * 0.44, y: vh * 0.42, z: -1, s: 0.26 }
      : { x: vw * 0.5 - 0.35, y: vh * 0.04, z: -0.5, s: 0.55 };
    const outro = { x: 0, y: vh * 0.2, z: -2.6, s: mobile ? 0.65 : 0.95 };

    let tx: number, ty: number, tz: number, ts: number;
    if (s.h < 0.95) {
      tx = hero.x; ty = hero.y; tz = hero.z;
      ts = 0; // the katana owns the hero; the eye opens once the manifesto starts
    } else {
      tx = side.x; ty = side.y; tz = side.z;
      ts = side.s * smoothstep(1.0, 1.4, s.h);
    }
    tx = lerp(tx, outro.x, s.outro);
    ty = lerp(ty, outro.y, s.outro);
    tz = lerp(tz, outro.z, s.outro);
    ts = lerp(ts, outro.s, s.outro);
    ts *= 1 - s.workVis; // step aside for the Work flythrough

    const sc = damp(g.scale.x, ts, 5, dt);
    g.scale.setScalar(Math.max(sc, 0.0001));
    if (sc < 0.04) g.position.set(tx, ty, tz);
    else {
      g.position.x = damp(g.position.x, tx, 4, dt);
      g.position.y = damp(g.position.y, ty, 4, dt);
      g.position.z = damp(g.position.z, tz, 4, dt);
    }

    // ---------- gaze: the eye follows the cursor (+ tiny idle saccades)
    const sx = Math.sin(t * 0.7) * 0.15 + Math.sin(t * 2.3) * 0.04;
    const sy = Math.cos(t * 0.5) * 0.1;
    dummy.position.copy(g.position);
    dummy.updateMatrixWorld();
    dummy.lookAt(state.pointer.x * vw * 0.5 + sx, state.pointer.y * vh * 0.5 + sy, 6);
    m.quaternion.slerp(dummy.quaternion, 1 - Math.exp(-6 * dt));
  });

  return (
    <group ref={group} scale={0.0001}>
      <mesh position={[0, 0, -0.6]} scale={4.4} material={auraMat}>
        <planeGeometry />
      </mesh>
      <mesh ref={mesh} material={eyeMat}>
        <sphereGeometry args={[1, 96, 96]} />
      </mesh>
    </group>
  );
}
