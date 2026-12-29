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
/** Photos that fly past on both sides between the screens: our own work, ads and 3D pictures. */
const PHOTOS = ["/store/web-studio.webp", "/work/ad-hook.jpg", "/store/ad-product.webp", "/work/store-cards-2.jpg", "/store/web-legendary.webp", "/work/eye-in-castle.jpg", "/store/combo-usb.webp", "/work/ad-turn.jpg", "/store/ad-launch.webp", "/work/knc404-work.jpg", "/store/web-store.webp", "/work/ad-proof.jpg"];
const PHOTO_GAP = 2.1;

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

  const photos = useMemo(
    () =>
      PHOTOS.map(() => ({
        ratio: 1,
        material: new THREE.ShaderMaterial({ vertexShader: screenVertex, fragmentShader: screenFragment, uniforms: { uMap: { value: null }, uBend: { value: 0 }, uShift: { value: 0 }, uOpacity: { value: 0 }, uTime: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
      })),
    [],
  );
  const asked = useRef(false);
  useEffect(
    () => () =>
      photos.forEach(({ material }) => {
        (material.uniforms.uMap.value as THREE.Texture | null)?.dispose();
        material.dispose();
      }),
    [photos],
  );
  const flat = useMemo(() => new THREE.PlaneGeometry(1, 1, 20, 12), []);
  useEffect(() => () => flat.dispose(), [flat]);

  const geometry = useMemo(() => new THREE.PlaneGeometry(1, SCREEN_H / SCREEN_W, 48, 30), []);
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const s = sceneState;
    time.current += dt;
    const vis = s.workVis;
    if (!asked.current && s.workRaw > -1.6 && !s.sub) {
      asked.current = true; // the photos are fetched shortly before they are seen
      const loader = new THREE.TextureLoader();
      PHOTOS.forEach((src, i) =>
        loader.load(src, (t) => {
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = 4;
          photos[i].ratio = t.image.height / t.image.width;
          photos[i].material.uniforms.uMap.value = t;
        }),
      );
    }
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

    g.children.forEach((child, all) => {
      if (all >= n) {
        const i = all - n;
        const { material, ratio } = photos[i];
        const mesh = child as THREE.Mesh;
        const z = -(1.4 + i * PHOTO_GAP);
        const worldZ = g.position.z + z;
        mesh.visible = !!material.uniforms.uMap.value && worldZ > -13 && worldZ < 4.4;
        if (!mesh.visible) return;
        const side = i % 2 ? 1 : -1;
        const w = mobile ? vw * (ratio > 1.1 ? 0.3 : 0.42) : ratio > 1.1 ? 1.05 : 1.6;
        mesh.scale.set(w, w * ratio, 1);
        mesh.position.set(side * (mobile ? vw * 0.36 : 2.55), (i % 4 < 2 ? 1 : -1) * vh * (mobile ? 0.25 : 0.2) + Math.sin(time.current * 0.7 + i * 2) * 0.05, z);
        mesh.rotation.set(0, -side * (0.42 - state.pointer.x * side * 0.1), side * 0.05 + Math.sin(time.current * 0.5 + i) * 0.03);
        material.uniforms.uOpacity.value = smoothstep(-13, -8, worldZ) * (1 - smoothstep(3.2, 4.4, worldZ)) * vis;
        material.uniforms.uBend.value = damp(material.uniforms.uBend.value, bend * 0.6, 6, dt);
        material.uniforms.uTime.value = time.current;
        return;
      }
      const i = all;
      const mesh = child as THREE.Mesh;
      const m = items[i].material;
      const u = m.uniforms;
      const worldZ = g.position.z - i * WORK_GAP;
      // the next screen waits as a faint preview, then fades up as it arrives
      const fade = smoothstep(-8, -2.2, worldZ) * (1 - smoothstep(2.6, 4.6, worldZ));
      u.uOpacity.value = fade * vis;
      u.uBend.value = damp(u.uBend.value, bend, 6, dt);
      u.uShift.value = damp(u.uShift.value, shift, 6, dt);
      u.uTime.value = time.current;

      const side = i % 2 === 0 ? 1 : -1;
      const width = mobile ? vw * 0.74 : 3.3; // screens sit at z≈1.6, closer than z=0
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
        <mesh key={i} position={[0, 0, -i * WORK_GAP]} geometry={geometry} material={it.material} renderOrder={2} />
      ))}
      {photos.map((it, i) => (
        <mesh key={PHOTOS[i]} geometry={flat} material={it.material} renderOrder={1} visible={false} />
      ))}
    </group>
  );
}
