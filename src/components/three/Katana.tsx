"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { appState } from "@/lib/state";
import { sceneState, smoothstep } from "./sceneState";
import { slashFragment, slashVertex } from "./shaders";
import { cutFragment } from "./slashShaders";

const damp = THREE.MathUtils.damp;
const lerp = THREE.MathUtils.lerp;

/* ------------------------------------------------------------------ *
 *  Geometry + textures — everything is generated in code, no assets.  *
 * ------------------------------------------------------------------ */

const L = 3.4; // blade length (habaki → start of tip)
const CURVE = 0.2; // sori (curvature)
const W0 = 0.16; // blade width at the base
const TIP = 3.79; // from the hand to the point

const center = (t: number) => -CURVE * t * t;
const width = (t: number) => W0 * (1 - 0.32 * t);
const edgeX = (t: number) => center(t) + width(t) / 2;
const spineX = (t: number) => center(t) - width(t) / 2;

function bladeGeometry() {
  const s = new THREE.Shape();
  const N = 40;
  s.moveTo(spineX(0), 0);
  s.lineTo(edgeX(0), 0);
  for (let i = 1; i <= N; i++) {
    const t = i / N;
    s.lineTo(edgeX(t), t * L);
  }
  // kissaki: the edge sweeps up and back to meet the spine at the point
  const tipX = spineX(1) - 0.01;
  s.quadraticCurveTo(edgeX(1) + 0.005, L + 0.2, tipX, L + 0.3);
  s.lineTo(spineX(1), L);
  for (let i = N - 1; i >= 0; i--) {
    const t = i / N;
    s.lineTo(spineX(t), t * L);
  }
  const depth = 0.028;
  const g = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.006,
    bevelSegments: 3,
    curveSegments: 16,
  });
  g.translate(0, 0, -depth / 2);
  // planar UVs: u across the blade, v along it
  g.computeBoundingBox();
  const bb = g.boundingBox!;
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) - bb.min.x) / (bb.max.x - bb.min.x), (pos.getY(i) - bb.min.y) / (bb.max.y - bb.min.y));
  }
  uv.needsUpdate = true;
  g.computeVertexNormals();
  return { g, bb };
}

/** Steel colour (with a wavy hamon temper line) + an emissive map for the glowing red edge. */
function bladeTextures(bb: THREE.Box3, blue: boolean) {
  const W = 256, H = 2048;
  const mk = () => {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    return c;
  };
  const colorC = mk(), emitC = mk(), roughC = mk();
  const col = colorC.getContext("2d")!;
  const emi = emitC.getContext("2d")!;
  const rou = roughC.getContext("2d")!;
  const spanX = bb.max.x - bb.min.x, spanY = bb.max.y - bb.min.y;
  const u = (x: number) => ((x - bb.min.x) / spanX) * W;

  col.fillStyle = "#6f6a6c";
  col.fillRect(0, 0, W, H);
  emi.fillStyle = "#000";
  emi.fillRect(0, 0, W, H);
  rou.fillStyle = "#3a3a3a";
  rou.fillRect(0, 0, W, H);

  for (let r = 0; r < H; r++) {
    const y = (1 - r / H) * spanY + bb.min.y; // canvas row → blade y (flipY)
    const t = Math.min(1, Math.max(0, y / L));
    const e = u(edgeX(t)), sp = u(spineX(t));
    if (y < 0 || y > L + 0.3) continue;
    const wpx = e - sp;
    // shinogi-ji (spine side): darker, more polished steel
    col.fillStyle = "#4b4749";
    col.fillRect(sp, r, wpx * 0.45, 1);
    // hamon: frosty temper line that waves along the blade
    const wave = Math.sin(y * 9) * 0.06 + Math.sin(y * 23 + 1.3) * 0.035 + Math.sin(y * 51) * 0.015;
    const hamon = e - wpx * (0.36 + wave);
    const g = col.createLinearGradient(hamon - 6, 0, e, 0);
    g.addColorStop(0, "#77727a");
    g.addColorStop(0.12, "#d9d6db");
    g.addColorStop(1, "#bfbcc2");
    col.fillStyle = g;
    col.fillRect(hamon - 6, r, e - hamon + 6, 1);
    rou.fillStyle = "#6a6a6a"; // the tempered edge is frostier (rougher)
    rou.fillRect(hamon, r, e - hamon, 1);
    // glowing edge
    if (blue) {
      const glow = emi.createLinearGradient(hamon - 4, 0, e, 0);
      glow.addColorStop(0, "#000820");
      glow.addColorStop(0.5, "#04308c");
      glow.addColorStop(1, "#1478ff");
      emi.fillStyle = glow;
      emi.fillRect(hamon - 4, r, e - hamon + 6, 1);
    }
    emi.fillStyle = blue ? "#5cc0ff" : "#ff2030";
    emi.fillRect(e - Math.max(2, wpx * 0.05), r, Math.max(2, wpx * 0.05) + 2, 1);
  }
  // fine polishing scratches along the blade
  col.globalAlpha = 0.05;
  for (let i = 0; i < 140; i++) {
    col.fillStyle = i % 2 ? "#fff" : "#000";
    col.fillRect(Math.random() * W, 0, 1, H);
  }
  col.globalAlpha = 1;

  const tex = (c: HTMLCanvasElement, srgb: boolean) => {
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  return { map: tex(colorC, true), emissiveMap: tex(emitC, true), roughnessMap: tex(roughC, false) };
}

/** Tsuka-ito: black silk wrap crossing over red ray-skin, as a tiling texture. */
function wrapTexture(blue: boolean) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const x = c.getContext("2d")!;
  x.fillStyle = blue ? "#0a2f9a" : "#7a0710";
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    x.fillStyle = `rgba(${blue ? 90 : 255},${80 + Math.random() * 80},${blue ? 255 : 80 + Math.random() * 60},${Math.random() * 0.25})`;
    x.beginPath();
    x.arc(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2, 0, Math.PI * 2);
    x.fill();
  }
  x.strokeStyle = "#0c0a0b";
  x.lineWidth = 78;
  x.beginPath();
  x.moveTo(-40, -40);
  x.lineTo(296, 296);
  x.moveTo(296, -40);
  x.lineTo(-40, 296);
  x.stroke();
  // silk sheen
  x.strokeStyle = "rgba(255,255,255,0.06)";
  x.lineWidth = 2;
  for (let k = -256; k < 512; k += 9) {
    x.beginPath();
    x.moveTo(k, 0);
    x.lineTo(k + 256, 256);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 7);
  t.anisotropy = 8;
  return t;
}

function tsubaGeometry() {
  const s = new THREE.Shape();
  s.absellipse(0, 0, 0.3, 0.25, 0, Math.PI * 2, false, 0);
  const holes: [number, number, number][] = [
    [0.17, 0, 0.045],
    [-0.17, 0, 0.045],
  ];
  for (const [hx, hy, r] of holes) {
    const h = new THREE.Path();
    h.absarc(hx, hy, r, 0, Math.PI * 2, true);
    s.holes.push(h);
  }
  const slot = new THREE.Path();
  slot.absellipse(0, 0, 0.07, 0.035, 0, Math.PI * 2, true, 0);
  s.holes.push(slot);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 48,
  });
  g.translate(0, 0, -0.02);
  g.rotateX(Math.PI / 2);
  return g;
}

/** A small dark studio with red and white light panels, baked into an env map for reflections. */
function useStudioEnvironment(blue: boolean) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const env = new THREE.Scene();
    env.background = new THREE.Color("#000000");
    const panel = (w: number, h: number, color: THREE.Color, p: [number, number, number], lookAt = true) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
      m.position.set(...p);
      if (lookAt) m.lookAt(0, 0, 0);
      env.add(m);
    };
    panel(8, 3, new THREE.Color(6, 6, 6.4), [0, 6, 2]); // white softbox overhead
    panel(1.2, 10, blue ? new THREE.Color(0.25, 1.6, 7) : new THREE.Color(7, 0.25, 0.3), [-6, 0, 1]); // red strip left
    panel(1.2, 10, blue ? new THREE.Color(0.15, 0.9, 4) : new THREE.Color(4, 0.15, 0.2), [6, 0, -2]); // red strip right
    panel(10, 1, new THREE.Color(2.5, 2.4, 2.6), [0, -1, 7]); // low front fill
    const pm = new THREE.PMREMGenerator(gl);
    const rt = pm.fromScene(env, 0.035);
    scene.environment = rt.texture;
    return () => {
      scene.environment = null;
      rt.dispose();
      pm.dispose();
      env.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry.dispose();
          (mesh.material as THREE.Material).dispose();
        }
      });
    };
  }, [gl, scene, blue]);
}

/* ------------------------------------------------------------------ *
 *  The katana + its choreography                                     *
 * ------------------------------------------------------------------ */

export default function Katana({ blue = false }: { blue?: boolean }) {
  useStudioEnvironment(blue);
  const root = useRef<THREE.Group>(null);
  const sword = useRef<THREE.Group>(null);
  const glint = useRef<THREE.PointLight>(null);
  const cut = useRef<THREE.Mesh>(null);
  const speed = useRef(0);
  const enter = useRef(0);

  const parts = useMemo(() => {
    const { g: blade, bb } = bladeGeometry();
    const tx = bladeTextures(bb, blue);
    const bladeMat = new THREE.MeshPhysicalMaterial({
      color: "#ffffff",
      map: tx.map,
      metalness: 1,
      roughness: 1,
      roughnessMap: tx.roughnessMap,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      emissive: new THREE.Color("#ffffff"),
      emissiveMap: tx.emissiveMap,
      emissiveIntensity: 2.8,
      envMapIntensity: 1.25,
    });
    const iron = new THREE.MeshStandardMaterial({ color: "#1a1416", metalness: 0.9, roughness: 0.42, envMapIntensity: 1.2 });
    const brass = new THREE.MeshStandardMaterial({ color: "#b8863b", metalness: 1, roughness: 0.25 });
    const wrap = new THREE.MeshStandardMaterial({ map: wrapTexture(blue), metalness: 0.15, roughness: 0.75 });
    const tsuba = tsubaGeometry();
    const handle = new THREE.CylinderGeometry(0.068, 0.074, 1.15, 40, 1);
    const habaki = new THREE.BoxGeometry(0.19, 0.12, 0.07);
    const fuchi = new THREE.CylinderGeometry(0.08, 0.08, 0.05, 40);
    const kashira = new THREE.SphereGeometry(0.078, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    const slashMat = new THREE.ShaderMaterial({
      vertexShader: slashVertex,
      fragmentShader: slashFragment,
      uniforms: { uProgress: { value: 0 }, uOpacity: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const slash = new THREE.RingGeometry(2.2, 3.9, 96, 1, 0, Math.PI * 1.15);
    const cutMat = new THREE.ShaderMaterial({
      vertexShader: slashVertex,
      fragmentShader: cutFragment,
      uniforms: { uSpread: { value: 1 }, uOpacity: { value: 0 } },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const cut = new THREE.RingGeometry(TIP * 0.45, TIP, 72, 1, Math.PI / 2 - 2.2, 2.28);
    return { blade, bladeMat, iron, brass, wrap, tsuba, handle, habaki, fuchi, kashira, slashMat, slash, cutMat, cut };
  }, [blue]);

  useEffect(
    () => () => {
      for (const v of Object.values(parts)) {
        const d = v as { dispose?: () => void; map?: THREE.Texture | null };
        d.map?.dispose();
        d.dispose?.();
      }
    },
    [parts],
  );

  useFrame((state, dt) => {
    const g = root.current, sw = sword.current;
    if (!g || !sw) return;
    const s = sceneState;
    const t = state.clock.elapsedTime;
    const vh = 2 * 6 * Math.tan(THREE.MathUtils.degToRad(20));
    const vw = vh * (state.size.width / state.size.height);
    const mobile = vw < 5;

    // entrance: the blade glides in once the preloader opens
    enter.current = damp(enter.current, appState.ready ? 1 : 0, 1.6, dt);
    const e = enter.current;

    // scroll: the sword swings through a slash, then leaves
    const swing = smoothstep(0.08, 0.5, s.h);
    const leave = smoothstep(0.45, 0.85, s.h);
    g.visible = leave < 0.999;

    const baseX = mobile ? -0.1 : vw * 0.17;
    const baseY = mobile ? 0.15 : 0.1;
    const sc = mobile ? 0.48 : 0.78;
    g.position.x = damp(g.position.x, lerp(baseX + (1 - e) * 2.5, -vw * 0.05, swing), 5, dt);
    g.position.y = damp(g.position.y, baseY + Math.sin(t * 0.8) * 0.05 + leave * 1.5, 5, dt);
    g.position.z = damp(g.position.z, -leave * 6, 5, dt);
    g.scale.setScalar(sc * (1 - leave * 0.4));

    // idle pose: diagonal, edge facing the viewer, breathing slightly; follows the cursor
    const idleZ = -0.62 + Math.sin(t * 0.5) * 0.03;
    const rz = lerp(idleZ, idleZ + 2.4, swing) + (1 - e) * -0.6;
    const before = sw.rotation.z;
    sw.rotation.z = damp(sw.rotation.z, rz, 6, dt);
    sw.rotation.y = damp(sw.rotation.y, -0.5 + state.pointer.x * 0.35 + Math.sin(t * 0.4) * 0.08 + swing * 1.2, 3, dt);
    sw.rotation.x = damp(sw.rotation.x, 0.15 - state.pointer.y * 0.2, 3, dt);

    // slash trail flares during the swing
    const u = parts.slashMat.uniforms;
    u.uProgress.value = swing;
    u.uOpacity.value = Math.sin(Math.PI * Math.min(1, swing * 1.05)) * (1 - leave);
    if (cut.current) {
      speed.current = damp(speed.current, (sw.rotation.z - before) / Math.max(dt, 0.001), 16, dt);
      const v = Math.abs(speed.current);
      cut.current.visible = v > 1.2 && leave < 1;
      cut.current.scale.x = Math.sign(speed.current) || 1; // always behind the blade, both ways
      parts.cutMat.uniforms.uSpread.value = Math.min(0.2 + v * 0.26, 2.2);
      parts.cutMat.uniforms.uOpacity.value = smoothstep(1.2, 3, v) * (1 - leave);
    }

    // a light glint runs up the blade every few seconds
    if (glint.current) {
      const cyc = (t * 0.28) % 1;
      const k = smoothstep(0, 0.35, cyc) * (1 - smoothstep(0.35, 0.5, cyc));
      glint.current.position.set(0.3, -0.3 + smoothstep(0, 0.5, cyc) * (L + 0.8), 0.6);
      glint.current.intensity = (6 * k + s.pulse * 14) * e;
    }
    // the edge flares on every click
    parts.bladeMat.emissiveIntensity = 2.8 + s.pulse * 5;
  });

  return (
    <group ref={root}>
      {!blue && <mesh geometry={parts.slash} material={parts.slashMat} rotation={[0, 0, -0.35]} position={[0, -0.6, -0.3]} />}
      <group ref={sword} position={[0, -1.2, 0]}>
        <pointLight ref={glint} color="#ffffff" distance={2.2} decay={2} />
        {blue && <mesh ref={cut} geometry={parts.cut} material={parts.cutMat} position={[0, 0, -0.05]} />}
        <mesh geometry={parts.blade} material={parts.bladeMat} position={[0, 0.08, 0]} />
        <mesh geometry={parts.habaki} material={parts.brass} position={[spineX(0) + W0 / 2, 0.06, 0]} />
        <mesh geometry={parts.tsuba} material={parts.iron} position={[0, -0.02, 0]} />
        <mesh geometry={parts.fuchi} material={parts.iron} position={[0, -0.07, 0]} scale={[1.25, 1, 0.85]} />
        <mesh geometry={parts.handle} material={parts.wrap} position={[0, -0.67, 0]} scale={[1.25, 1, 0.85]} />
        <mesh geometry={parts.kashira} material={parts.iron} position={[0, -1.24, 0]} rotation={[Math.PI, 0, 0]} scale={[1.25, 0.7, 0.85]} />
      </group>
      <ambientLight intensity={0.05} />
      <directionalLight position={[-3, 4, 5]} intensity={1.2} color="#ffe9e6" />
      <directionalLight position={[4, -1, -3]} intensity={5} color={blue ? "#2f7dff" : "#ff4a5a"} />
      <pointLight position={[-2.5, -1.5, 2]} intensity={8} distance={7} color={blue ? "#3f8cff" : "#ff9a45"} />
    </group>
  );
}
