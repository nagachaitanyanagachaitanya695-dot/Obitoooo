"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { sceneState, smoothstep } from "./sceneState";
import { particlesFragment, particlesVertex } from "./particleShaders";
import { brainPoints, STAGES } from "./shapes";

const { damp, lerp } = THREE.MathUtils;

/** Page offset where each stage begins. Re-measured now and then, not every frame, to avoid layout work. */
function measureStages() {
  return STAGES.map(({ selector }) => {
    const el = document.querySelector(selector);
    const box = el?.closest("[data-fx]") ?? el;
    return box ? box.getBoundingClientRect().top + window.scrollY : Infinity;
  });
}

export default function Particles() {
  const gl = useThree((s) => s.gl);
  const time = useRef(0);
  const points = useRef<THREE.Points>(null);
  const stage = useRef({ at: 0, clock: 0, tops: [] as number[], age: Infinity });

  const geometry = useMemo(() => {
    const mobile = typeof window !== "undefined" && window.innerWidth < 768;
    const discCount = mobile ? 3500 : 8000;
    const count = mobile ? 6500 : 16000;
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
    g.setAttribute("aExtra", new THREE.BufferAttribute(new Float32Array(count).fill(1, discCount), 1));
    g.setAttribute("aSeed", new THREE.BufferAttribute(new Float32Array(count * 3).map(() => Math.random()), 3));
    g.setAttribute("aBrain", new THREE.BufferAttribute(brainPoints(count), 3));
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
          uClock: { value: 0 },
          uFrom: { value: 0 },
          uTo: { value: 0 },
          uMix: { value: 0 },
          uGlow: { value: 1 },
          uFit: { value: 1 },
          uVel: { value: 0 },
          uPulse: { value: 0 },
          uOffset: { value: new THREE.Vector3() },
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

  useFrame((state, dt) => {
    const s = sceneState;
    const u = material.uniforms;
    time.current += dt * (1 + s.suck * 6 + Math.min(Math.abs(s.vel) / 800, 4));
    u.uTime.value = time.current;
    u.uSuck.value = s.suck;
    u.uPixelRatio.value = gl.getPixelRatio();

    // ---------- which shape: a single number that glides through the stages with the scroll
    const st = stage.current;
    const vh = window.innerHeight;
    let target = 0;
    if (!s.sub) {
      if (++st.age > 40) {
        st.tops = measureStages();
        st.age = 0;
      }
      const centre = s.y + vh / 2;
      for (let i = 1; i < STAGES.length; i++) {
        // the first change waits until the vortex has finished swallowing the hero
        const from = st.tops[i] + (i === 1 ? 0.5 : 0) * vh;
        target += smoothstep(from, from + 0.75 * vh, centre);
      }
    }
    st.at = damp(st.at, target, 5, dt);
    if (Math.abs(st.at - target) < 0.001) st.at = target;
    // shapes turn faster while you scroll, then settle
    st.clock += Math.min(dt, 0.05) * (1 + Math.min(Math.abs(s.vel) / 450, 4));
    u.uVel.value = damp(u.uVel.value, THREE.MathUtils.clamp(s.vel / 2600, -1, 1), 5, dt);
    u.uPulse.value = s.pulse;

    const i = Math.min(Math.floor(st.at), STAGES.length - 1);
    const a = STAGES[i];
    const b = STAGES[Math.min(i + 1, STAGES.length - 1)];
    const mix = st.at - i;
    s.shape = lerp(a.shape ? 1 : 0, b.shape ? 1 : 0, mix);
    const aspect = state.size.width / state.size.height;
    const wide = aspect > 1.1;
    u.uClock.value = st.clock;
    u.uFrom.value = a.shape;
    u.uTo.value = b.shape;
    u.uMix.value = mix;
    // the castle fills the first screen: the particles come with the first words after it
    const here = s.shape * (1 - s.workVis);
    if (points.current) points.current.visible = here > 0.01 && !s.lite;
    u.uGlow.value = lerp(a.glow, b.glow, mix) * (wide ? 1.5 : 1.15) * here;
    u.uFit.value = wide ? 1 : 0.72;
    (u.uOffset.value as THREE.Vector3).set(
      wide ? lerp(a.side, b.side, mix) * Math.min(1.9, aspect) : 0,
      0,
      -1.6,
    );
  });

  const vh = 2 * 6 * Math.tan(THREE.MathUtils.degToRad(20));

  return (
    <points
      ref={points}
      visible={false}
      geometry={geometry}
      material={material}
      position={[0, vh * 0.1, -0.5]}
      rotation={[1.2, 0, 0.25]}
      frustumCulled={false}
    />
  );
}
