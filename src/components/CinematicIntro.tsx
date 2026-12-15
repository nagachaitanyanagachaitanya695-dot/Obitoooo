"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";

const STORAGE_KEY = "knc-intro-played";
const TOTAL_DURATION = 8000;

function smoothstep(a: number, b: number, t: number): number {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}

/* ─── K, N, C letter geometry ─── */
const H = 1.6, B = 0.24, D = 0.16;

function kShapes(): THREE.Shape[] {
  const s1 = new THREE.Shape();
  s1.moveTo(0, 0); s1.lineTo(B, 0); s1.lineTo(B, H); s1.lineTo(0, H); s1.closePath();
  const s2 = new THREE.Shape();
  const dx = H * 0.5 - B;
  s2.moveTo(B, H * 0.5 - B * 0.5);
  s2.lineTo(B + dx, H); s2.lineTo(B + dx - B * 1.1, H);
  s2.lineTo(B, H * 0.5 + B * 0.3); s2.closePath();
  const s3 = new THREE.Shape();
  s3.moveTo(B, H * 0.5 + B * 0.1);
  s3.lineTo(B + dx + B * 0.2, 0); s3.lineTo(B + dx + B * 1.3, 0);
  s3.lineTo(B, H * 0.5 + B * 0.6); s3.closePath();
  return [s1, s2, s3];
}

function nShapes(): THREE.Shape[] {
  const s1 = new THREE.Shape();
  s1.moveTo(0, 0); s1.lineTo(B, 0); s1.lineTo(B, H); s1.lineTo(0, H); s1.closePath();
  const s2 = new THREE.Shape();
  const w = H * 0.55;
  s2.moveTo(B * 0.5, H); s2.lineTo(B * 1.1, H);
  s2.lineTo(w, B * 0.4); s2.lineTo(w - B * 0.6, 0); s2.closePath();
  const s3 = new THREE.Shape();
  const w2 = H * 0.55;
  s3.moveTo(w2, 0); s3.lineTo(w2 + B, 0); s3.lineTo(w2 + B, H); s3.lineTo(w2, H); s3.closePath();
  return [s1, s2, s3];
}

function cShape(): THREE.Shape {
  const s = new THREE.Shape();
  const r = H * 0.5, t = B;
  const startAngle = -Math.PI * 0.3, endAngle = Math.PI * 0.3;
  for (let i = 0; i <= 32; i++) {
    const a = endAngle + (Math.PI * 2 - (endAngle - startAngle)) * (i / 32);
    const px = r * Math.cos(a), py = r * Math.sin(a) + r;
    if (i === 0) s.moveTo(px, py); else s.lineTo(px, py);
  }
  for (let i = 32; i >= 0; i--) {
    const a = endAngle + (Math.PI * 2 - (endAngle - startAngle)) * (i / 32);
    const ir = r - t;
    const px = ir * Math.cos(a), py = ir * Math.sin(a) + r;
    s.lineTo(px, py);
  }
  s.closePath();
  return s;
}

/* ─── Vortex tunnel constants ─── */
const TUNNEL_RINGS = 30;
const SPIRAL_ARMS = 6;
const TUNNEL_DEPTH = 16;
const PORTAL_RADIUS = 3.5;
const SPIRAL_TURNS = Math.PI * 5;

/* ─── Spiral arm energy shader ─── */
const armVS = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const armFS = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform float uReveal;
  varying vec2 vUv;

  void main() {
    float depth = vUv.y;

    // Reveal from deep end outward (back-to-front)
    if (depth < 1.0 - uReveal) discard;

    // Energy pulse traveling into the tunnel
    float pulse = sin(depth * 25.0 - uTime * 5.0) * 0.5 + 0.5;
    pulse = pow(pulse, 2.5);

    // Brighter toward the front opening
    float fade = pow(1.0 - depth, 0.6);

    // Cross-section glow: bright center, dark edges
    float cross = 1.0 - 2.0 * abs(vUv.x - 0.5);
    cross = pow(max(cross, 0.0), 0.4);

    vec3 col = vec3(0.85, 0.06, 0.12) * (pulse * 0.7 + 0.3) * fade * cross;
    col += vec3(0.3, 0.015, 0.04) * fade * cross;

    float a = (pulse * 0.5 + 0.4) * fade * cross * uIntensity;
    gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
  }
`;

/* ─── Background void glow shader ─── */
const glowVS = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const glowFS = /* glsl */ `
  uniform float uIntensity;
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vec2 c = vUv * 2.0 - 1.0;
    float d = length(c);
    float g = exp(-d * 1.6) * uIntensity;
    // Subtle pulse
    g *= 0.9 + 0.1 * sin(uTime * 2.0);
    vec3 col = vec3(0.5, 0.03, 0.08) * g;
    gl_FragColor = vec4(col, g * 0.5);
  }
`;

/* ─── Build a spiral curve for one arm ─── */
function spiralCurve(index: number, total: number): THREE.CatmullRomCurve3 {
  const base = (index / total) * Math.PI * 2;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    const a = base + t * SPIRAL_TURNS;
    const r = PORTAL_RADIUS * (1 - t * 0.75);
    pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, -t * TUNNEL_DEPTH));
  }
  return new THREE.CatmullRomCurve3(pts);
}

/* ─── Particle helpers ─── */
function resetParticle(pos: Float32Array, vel: Float32Array, life: Float32Array, i: number) {
  const angle = Math.random() * Math.PI * 2;
  const r = 0.5 + Math.random() * PORTAL_RADIUS;
  pos[i * 3] = Math.cos(angle) * r;
  pos[i * 3 + 1] = Math.sin(angle) * r;
  pos[i * 3 + 2] = -(Math.random() * 3);
  vel[i * 3] = 0.5 + Math.random();
  vel[i * 3 + 1] = 0.002 + Math.random() * 0.005;
  vel[i * 3 + 2] = 0.01 + Math.random() * 0.03;
  life[i * 2] = 0;
  life[i * 2 + 1] = 2 + Math.random() * 3;
}

function createParticles(count: number) {
  const pos = new Float32Array(count * 3);
  const vel = new Float32Array(count * 3);
  const life = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    resetParticle(pos, vel, life, i);
    life[i * 2] = Math.random() * 3;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xff2030, size: 0.04, transparent: true, opacity: 0.7,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
  });
  return { geo, pos, vel, life, mat };
}

/* ═══════════════════════════════════════════
   Component
   ═══════════════════════════════════════════ */
export default function CinematicIntro() {
  const [phase, setPhase] = useState<"idle" | "playing" | "exit" | "done">("idle");
  const mountRef = useRef<HTMLDivElement>(null);

  const skip = useCallback(() => {
    if (phase === "done") return;
    setPhase("exit");
  }, [phase]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (sessionStorage.getItem(STORAGE_KEY)) { setPhase("done"); return; }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      sessionStorage.setItem(STORAGE_KEY, "1"); setPhase("done"); return;
    }
    setPhase("playing");
  }, []);

  useEffect(() => {
    if (phase !== "exit") return;
    sessionStorage.setItem(STORAGE_KEY, "1");
    const t = setTimeout(() => setPhase("done"), 1200);
    return () => clearTimeout(t);
  }, [phase]);

  /* ─── Three.js scene ─── */
  useEffect(() => {
    if (phase !== "playing") return;
    const el = mountRef.current;
    if (!el) return;

    const tc = document.createElement("canvas");
    if (!(tc.getContext("webgl2") || tc.getContext("webgl"))) {
      sessionStorage.setItem(STORAGE_KEY, "1"); setPhase("done"); return;
    }

    const W = window.innerWidth, HH = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let disposed = false, raf = 0;

    /* ── Renderer ── */
    const renderer = new THREE.WebGLRenderer({
      antialias: dpr <= 1, alpha: false, powerPreference: "high-performance",
    });
    renderer.setSize(W, HH);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x000000, 0.05);

    const camera = new THREE.PerspectiveCamera(50, W / HH, 0.1, 100);
    camera.position.set(0, 0, 7);

    /* ══════════════════════════════════════
       VORTEX TUNNEL — real 3D spiral
       ══════════════════════════════════════ */
    const vortexGroup = new THREE.Group();
    const ringMeshes: THREE.Mesh[] = [];
    const ringMats: THREE.MeshBasicMaterial[] = [];

    for (let i = 0; i < TUNNEL_RINGS; i++) {
      const t = i / (TUNNEL_RINGS - 1);
      const radius = PORTAL_RADIUS * (1 - t * 0.72);
      const tube = 0.035 + (1 - t) * 0.03;
      const z = -t * TUNNEL_DEPTH;
      const rot = t * SPIRAL_TURNS;

      const geo = new THREE.TorusGeometry(radius, tube, 4, 64);
      const brightness = 0.15 + (1 - t) * 0.45;
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(brightness * 1.8, brightness * 0.08, brightness * 0.18),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.z = z;
      mesh.rotation.z = rot;
      mesh.scale.setScalar(0);
      vortexGroup.add(mesh);
      ringMeshes.push(mesh);
      ringMats.push(mat);
    }

    /* ── Spiral arms (TubeGeometry along spiral paths) ── */
    const armMat = new THREE.ShaderMaterial({
      vertexShader: armVS,
      fragmentShader: armFS,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0 },
        uReveal: { value: 0 },
      },
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const armGeos: THREE.TubeGeometry[] = [];
    for (let a = 0; a < SPIRAL_ARMS; a++) {
      const curve = spiralCurve(a, SPIRAL_ARMS);
      const geo = new THREE.TubeGeometry(curve, 80, 0.09, 4, false);
      vortexGroup.add(new THREE.Mesh(geo, armMat));
      armGeos.push(geo);
    }

    scene.add(vortexGroup);

    /* ── Spatial distortion panels (floating debris) ── */
    const slabs: { mesh: THREE.Mesh; speed: number }[] = [];
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const r = 2.5 + Math.random() * 2.5;
      const w = 0.4 + Math.random() * 0.8;
      const h = 0.8 + Math.random() * 1.5;
      const geo = new THREE.PlaneGeometry(w, h, 1, 4);
      const pa = geo.attributes.position.array as Float32Array;
      for (let v = 0; v < pa.length; v += 3) pa[v + 2] += pa[v + 1] * pa[v + 1] * 0.06;
      geo.computeVertexNormals();
      const mat = new THREE.MeshBasicMaterial({
        color: 0x300810, transparent: true, opacity: 0,
        side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(Math.cos(ang) * r, Math.sin(ang) * r, -1 - Math.random() * 6);
      mesh.lookAt(0, 0, mesh.position.z - 5);
      mesh.rotation.z += (Math.random() - 0.5) * 1.0;
      scene.add(mesh);
      slabs.push({ mesh, speed: 0.3 + Math.random() * 0.5 });
    }

    /* ── Background glow (deep void) ── */
    const bgGlowMat = new THREE.ShaderMaterial({
      vertexShader: glowVS,
      fragmentShader: glowFS,
      uniforms: { uIntensity: { value: 0 }, uTime: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const bgGlow = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), bgGlowMat);
    bgGlow.position.z = -TUNNEL_DEPTH - 1;
    scene.add(bgGlow);

    /* ── Initial spark (before rings appear) ── */
    const spark = new THREE.PointLight(0xff2030, 0, 12);
    spark.position.set(0, 0, -1);
    scene.add(spark);

    /* ══════════════════════════════════════
       KNC EMBLEM
       ══════════════════════════════════════ */
    const extOpts: THREE.ExtrudeGeometryOptions = {
      depth: D, bevelEnabled: true,
      bevelThickness: 0.025, bevelSize: 0.018, bevelSegments: 2, curveSegments: 1,
    };
    const eMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#8a7e84"),
      metalness: 0.95, roughness: 0.22,
      clearcoat: 0.9, clearcoatRoughness: 0.1,
      envMapIntensity: 2.5,
      emissive: new THREE.Color("#ff1020"),
      emissiveIntensity: 0.3,
    });
    const eGroup = new THREE.Group();

    const kGeos = kShapes().map(s => new THREE.ExtrudeGeometry(s, extOpts));
    const kGrp = new THREE.Group();
    kGeos.forEach(g => kGrp.add(new THREE.Mesh(g, eMat)));

    const nGeos = nShapes().map(s => new THREE.ExtrudeGeometry(s, extOpts));
    const nGrp = new THREE.Group();
    nGeos.forEach(g => nGrp.add(new THREE.Mesh(g, eMat)));

    const cGeo = new THREE.ExtrudeGeometry(cShape(), extOpts);
    const cMsh = new THREE.Mesh(cGeo, eMat);

    const kW = 1.05, nW = 1.0, cW = 0.88, eGap = 0.18;
    const totalW = kW + nW + cW + eGap * 2;
    let xOff = -totalW / 2;
    kGrp.position.set(xOff, -H / 2, 0); eGroup.add(kGrp); xOff += kW + eGap;
    nGrp.position.set(xOff, -H / 2, 0); eGroup.add(nGrp); xOff += nW + eGap;
    cMsh.position.set(xOff, -H / 2, 0); eGroup.add(cMsh);

    eGroup.position.z = 1;
    eGroup.scale.setScalar(0);
    scene.add(eGroup);

    /* ── Subtitle ── */
    const stCanvas = document.createElement("canvas");
    stCanvas.width = 512; stCanvas.height = 64;
    const stCtx = stCanvas.getContext("2d")!;
    stCtx.clearRect(0, 0, 512, 64);
    stCtx.fillStyle = "#ff2030";
    stCtx.font = "300 22px 'Instrument Serif', serif";
    stCtx.textAlign = "center"; stCtx.textBaseline = "middle";
    stCtx.letterSpacing = "8px";
    stCtx.fillText("CREATIVE TECHNOLOGY", 256, 32);
    const stTex = new THREE.CanvasTexture(stCanvas);
    stTex.colorSpace = THREE.SRGBColorSpace;
    const stMat = new THREE.MeshBasicMaterial({
      map: stTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const stPlane = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.4), stMat);
    stPlane.position.set(0, -1.2, 1.1);
    stMat.opacity = 0;
    scene.add(stPlane);

    /* ── Lighting ── */
    scene.add(new THREE.AmbientLight(0x1a0a10, 0.4));
    const keyLight = new THREE.DirectionalLight(0xffeedd, 2.0);
    keyLight.position.set(3, 4, 5); scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xff2030, 1.5);
    rimLight.position.set(-3, -1, 3); scene.add(rimLight);
    const ptLight = new THREE.PointLight(0xff2030, 8, 15);
    ptLight.position.set(0, 0, 2); scene.add(ptLight);
    const backLight = new THREE.PointLight(0xff0515, 5, 20);
    backLight.position.set(0, 0, -4); scene.add(backLight);

    /* ── Environment map (for emblem reflections) ── */
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envSc = new THREE.Scene();
    envSc.background = new THREE.Color(0x0a0005);
    const eL1 = new THREE.DirectionalLight(0xff2030, 2);
    eL1.position.set(1, 2, 3); envSc.add(eL1);
    const eL2 = new THREE.DirectionalLight(0xffeedd, 1);
    eL2.position.set(-2, -1, 1); envSc.add(eL2);
    const envRT = pmrem.fromScene(envSc, 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    /* ── Particles ── */
    const pCount = 250;
    const p = createParticles(pCount);
    const pMesh = new THREE.Points(p.geo, p.mat);
    scene.add(pMesh);

    /* ══════════════════════════════════════
       ANIMATION LOOP
       ══════════════════════════════════════ */
    const t0 = performance.now();

    const animate = () => {
      if (disposed) return;
      raf = requestAnimationFrame(animate);

      const elapsed = performance.now() - t0;
      const progress = Math.min(elapsed / TOTAL_DURATION, 1);
      const time = elapsed * 0.001;

      /* Phase curves */
      const pOpen = smoothstep(0.02, 0.35, progress);
      const armReveal = smoothstep(0.05, 0.4, progress);
      const eIn = smoothstep(0.35, 0.5, progress);
      const eFade = 1 - smoothstep(0.7, 0.82, progress);
      const stIn = smoothstep(0.42, 0.52, progress);
      const stOut = 1 - smoothstep(0.62, 0.72, progress);
      const camMove = smoothstep(0.72, 0.95, progress);
      const collapse = smoothstep(0.85, 1.0, progress);

      /* ── Initial spark (distortion forming) ── */
      spark.intensity = 25 * smoothstep(0, 0.05, progress) * (1 - smoothstep(0.1, 0.25, progress));

      /* ── Tunnel rings: cascade from deep center outward ── */
      for (let i = 0; i < TUNNEL_RINGS; i++) {
        const t = i / (TUNNEL_RINGS - 1);
        const revT = 1 - t;
        const ringReveal = smoothstep(revT * 0.6, revT * 0.6 + 0.4, pOpen);
        const sc = ringReveal * Math.max(1 - collapse * (1 - t * 0.5), 0);
        ringMeshes[i].scale.setScalar(Math.max(sc, 0));

        const baseOpacity = (0.25 + (1 - t) * 0.55) * ringReveal * (1 - collapse);
        const pulse = 1 + 0.2 * Math.sin(time * 3 + i * 0.5);
        ringMats[i].opacity = Math.min(baseOpacity * pulse, 1);

        ringMeshes[i].position.x = Math.sin(time * 0.4 + i * 0.5) * 0.03;
        ringMeshes[i].position.y = Math.cos(time * 0.35 + i * 0.4) * 0.03;
      }

      vortexGroup.rotation.z = time * 0.3;

      /* ── Spiral arms ── */
      armMat.uniforms.uTime.value = time;
      armMat.uniforms.uIntensity.value = armReveal * (1 - collapse);
      armMat.uniforms.uReveal.value = armReveal;

      /* ── Spatial slabs ── */
      for (const { mesh, speed } of slabs) {
        (mesh.material as THREE.MeshBasicMaterial).opacity = 0.1 * pOpen * (1 - collapse);
        mesh.rotation.z += 0.001 * speed;
        mesh.position.x *= 1 - 0.0003 * pOpen;
        mesh.position.y *= 1 - 0.0003 * pOpen;
      }

      /* ── Background glow ── */
      bgGlowMat.uniforms.uIntensity.value = pOpen * 0.6 * (1 - collapse);
      bgGlowMat.uniforms.uTime.value = time;

      /* ── KNC Emblem ── */
      const eScale = eIn * eFade;
      eGroup.scale.setScalar(eScale);
      eGroup.rotation.y = Math.sin(time * 0.5) * 0.08;
      eGroup.rotation.x = Math.sin(time * 0.3) * 0.03;
      eGroup.position.z = 1 + Math.sin(time * 0.4) * 0.1 - camMove * 3;
      eMat.emissiveIntensity = 0.3 + Math.sin(time * 2) * 0.15 + pOpen * 0.4;

      /* ── Subtitle ── */
      stMat.opacity = stIn * stOut;
      stPlane.position.z = 1.1 - camMove * 3;

      /* ── Camera ── */
      camera.position.z = 7 - camMove * 12;
      camera.position.y = Math.sin(time * 0.2) * 0.04;
      camera.position.x = Math.sin(time * 0.15) * 0.04;
      camera.lookAt(0, 0, camera.position.z - 5);

      /* ── Point light pulse ── */
      ptLight.intensity = 8 + Math.sin(time * 3) * 2 * pOpen;

      /* ── Particles: spiral inward and deeper ── */
      const posAttr = p.geo.getAttribute("position") as THREE.BufferAttribute;
      const posArr = posAttr.array as Float32Array;
      for (let i = 0; i < pCount; i++) {
        p.life[i * 2] += 0.016;
        if (p.life[i * 2] > p.life[i * 2 + 1]) {
          resetParticle(posArr, p.vel, p.life, i);
        }

        const px = posArr[i * 3];
        const py = posArr[i * 3 + 1];
        const angle = Math.atan2(py, px);
        const dist = Math.sqrt(px * px + py * py);

        posArr[i * 3] += Math.cos(angle + 1.57) * 0.015 * pOpen - px * p.vel[i * 3 + 1] * pOpen;
        posArr[i * 3 + 1] += Math.sin(angle + 1.57) * 0.015 * pOpen - py * p.vel[i * 3 + 1] * pOpen;
        posArr[i * 3 + 2] -= p.vel[i * 3 + 2] * pOpen;

        if (progress > 0.85) {
          posArr[i * 3] *= 0.97;
          posArr[i * 3 + 1] *= 0.97;
        }

        if (posArr[i * 3 + 2] < -TUNNEL_DEPTH || dist < 0.1) {
          resetParticle(posArr, p.vel, p.life, i);
        }
      }
      posAttr.needsUpdate = true;
      p.mat.opacity = 0.6 * pOpen * (1 - collapse);
      p.mat.size = 0.04 + pOpen * 0.02;

      renderer.render(scene, camera);

      if (progress >= 1) setPhase("exit");
    };

    animate();

    const onResize = () => {
      const nw = window.innerWidth, nh = window.innerHeight;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener("resize", onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      scene.traverse(obj => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
          else obj.material?.dispose();
        }
        if (obj instanceof THREE.Points) {
          obj.geometry?.dispose();
          (obj.material as THREE.Material)?.dispose();
        }
      });
      envRT.texture.dispose();
      stTex.dispose();
      renderer.dispose();
      if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement);
    };
  }, [phase]);

  if (phase === "done") return null;

  return (
    <div
      className="fixed inset-0 z-[200] bg-black"
      style={{
        opacity: phase === "exit" ? 0 : 1,
        transition: "opacity 1.2s cubic-bezier(0.4, 0, 0.2, 1)",
        pointerEvents: phase === "exit" ? "none" : "auto",
      }}
    >
      <div ref={mountRef} className="absolute inset-0" />
      {phase === "playing" && (
        <button
          onClick={skip}
          className="absolute bottom-8 right-8 z-10 rounded-full border border-bone/20 bg-black/60 px-5 py-2 font-mono text-xs uppercase tracking-[0.25em] text-bone/70 backdrop-blur transition-colors hover:border-blood hover:text-bone"
        >
          Skip Intro
        </button>
      )}
    </div>
  );
}
