"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { projects } from "@/content/site";
import { sceneState, smoothstep } from "./sceneState";
import { drawScreen, SCREEN_H, SCREEN_W } from "./screens";
import { screenFragment, screenVertex } from "./shaders";

const damp = THREE.MathUtils.damp;
export const WORK_GAP = 7; // distance between screens along z

/**
 * The Work section as a 3D flythrough: each project is a floating screen in a
 * tunnel, and scrolling moves the whole tunnel towards the camera.
 */
export default function WorkGallery() {
  const group = useRef<THREE.Group>(null);
  const time = useRef(0);
  const n = projects.length;

  const items = useMemo(() => {
    return projects.map((_, i) => {
      const canvas = document.createElement("canvas");
      canvas.width = SCREEN_W;
      canvas.height = SCREEN_H;
      drawScreen(canvas, i);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      const material = new THREE.ShaderMaterial({
        vertexShader: screenVertex,
        fragmentShader: screenFragment,
        uniforms: {
          uMap: { value: tex },
          uBend: { value: 0 },
          uShift: { value: 0 },
          uOpacity: { value: 0 },
          uTime: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      return { canvas, tex, material };
    });
  }, []);

  // Redraw once the web fonts are available so the mock sites use Anton / Geist Mono
  useEffect(() => {
    let alive = true;
    const display = getComputedStyle(document.documentElement).getPropertyValue("--font-anton");
    const redraw = () => {
      if (!alive) return;
      items.forEach((it, i) => {
        drawScreen(it.canvas, i);
        it.tex.needsUpdate = true;
      });
    };
    Promise.all([document.fonts.load(`40px ${display}`), document.fonts.ready]).then(redraw, redraw);
    return () => {
      alive = false;
      items.forEach((it) => {
        it.tex.dispose();
        it.material.dispose();
      });
    };
  }, [items]);

  const geometry = useMemo(() => new THREE.PlaneGeometry(1, SCREEN_H / SCREEN_W, 48, 30), []);
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const s = sceneState;
    time.current += dt;
    const vis = s.workVis;
    g.visible = vis > 0.001;
    if (!g.visible) return;

    const vh = 2 * 6 * Math.tan(THREE.MathUtils.degToRad(20));
    const vw = vh * (state.size.width / state.size.height);
    const mobile = vw < 5;

    // progress → tunnel offset (slightly beyond 0..1 so screens arrive and leave)
    const p = THREE.MathUtils.clamp(s.workRaw, -0.35, 1.2);
    const targetZ = 1.6 + p * (n - 1) * WORK_GAP;
    g.position.z = damp(g.position.z, targetZ, 5, dt);

    const v = s.vel / 1000;
    const bend = THREE.MathUtils.clamp(v * 0.25, -0.6, 0.6);
    const shift = Math.min(Math.abs(v) * 0.004, 0.02);

    g.children.forEach((child, i) => {
      const mesh = child as THREE.Mesh;
      const m = items[i].material;
      const u = m.uniforms;
      const worldZ = g.position.z - i * WORK_GAP;
      // the next screen waits as a faint preview, then fades up as it arrives
      const fade = smoothstep(-7, 0, worldZ) * (1 - smoothstep(2.6, 4.6, worldZ));
      u.uOpacity.value = fade * vis;
      u.uBend.value = damp(u.uBend.value, bend, 6, dt);
      u.uShift.value = damp(u.uShift.value, shift, 6, dt);
      u.uTime.value = time.current;

      const side = i % 2 === 0 ? 1 : -1;
      const width = mobile ? vw * 0.64 : 3.0; // screens sit at z≈1.6, closer than z=0
      mesh.scale.setScalar(width);
      mesh.position.x = mobile ? 0 : side * 0.95;
      mesh.position.y = mobile ? vh * 0.07 : side * 0.12;
      mesh.rotation.y = damp(mesh.rotation.y, (mobile ? 0 : -side * 0.15) + state.pointer.x * 0.12, 3, dt);
      mesh.rotation.x = damp(mesh.rotation.x, -state.pointer.y * 0.08, 3, dt);
      mesh.rotation.z = side * 0.02 + Math.sin(time.current * 0.6 + i) * 0.01;
    });
  });

  return (
    <group ref={group} visible={false}>
      {items.map((it, i) => (
        <mesh key={i} position={[0, 0, -i * WORK_GAP]} geometry={geometry} material={it.material} />
      ))}
    </group>
  );
}
