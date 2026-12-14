"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

const STORAGE_KEY = "knc-intro-played";
const TOTAL_DURATION = 7500;

function smoothstep(a: number, b: number, t: number): number {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}

/* ─── K, N, C letter geometry (adapted from KNCEmblem.tsx) ─── */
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

/* ─── Portal vortex shader ─── */
const portalVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vPos;
  void main() {
    vUv = uv;
    vPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const portalFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform float uCollapse;
  varying vec2 vUv;

  #define TAU 6.28318530718
  #define ARMS 7.0

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  void main() {
    vec2 uv = vUv * 2.0 - 1.0;
    float dist = length(uv);
    float angle = atan(uv.y, uv.x);

    // Spiral distortion
    float spiral = sin(angle * ARMS - dist * 8.0 + uTime * 2.5) * 0.5 + 0.5;
    float spiral2 = sin(angle * (ARMS - 2.0) + dist * 6.0 - uTime * 1.8) * 0.5 + 0.5;

    // Radial glow falloff
    float glow = exp(-dist * 2.0) * uIntensity;
    float ring = smoothstep(0.3, 0.0, abs(dist - 0.45 - sin(uTime * 1.5) * 0.05)) * uIntensity;

    // Crimson energy layers
    vec3 col1 = vec3(0.9, 0.08, 0.15) * spiral * glow * 2.0;
    vec3 col2 = vec3(1.0, 0.2, 0.1) * spiral2 * ring * 1.5;
    vec3 col3 = vec3(0.6, 0.0, 0.1) * exp(-dist * 4.0) * uIntensity;

    // Dark void in center
    float voidMask = smoothstep(0.15, 0.35, dist);
    float centerDark = 1.0 - exp(-dist * dist * 12.0);

    // Swirling noise
    float noise = hash(uv * 5.0 + uTime * 0.3) * 0.15;

    vec3 color = (col1 + col2 + col3) * voidMask * centerDark + noise * vec3(0.4, 0.02, 0.05) * glow;

    // Edge glow
    float edgeGlow = smoothstep(0.6, 0.4, dist) * smoothstep(0.0, 0.2, dist);
    color += vec3(1.0, 0.15, 0.2) * edgeGlow * 0.3 * uIntensity * (0.8 + 0.2 * sin(uTime * 3.0));

    // Collapse: everything pulls inward
    float collapseFade = 1.0 - uCollapse;
    color *= collapseFade;

    float alpha = (glow + ring * 0.5 + edgeGlow * 0.3) * collapseFade;
    alpha = clamp(alpha, 0.0, 1.0);

    gl_FragColor = vec4(color, alpha);
  }
`;

/* ─── Particle system for portal ─── */
function createParticleSystem(count: number): {
  geometry: THREE.BufferGeometry;
  positions: Float32Array;
  velocities: Float32Array;
  lifetimes: Float32Array;
  material: THREE.PointsMaterial;
} {
  const positions = new Float32Array(count * 3);
  const velocities = new Float32Array(count * 3);
  const lifetimes = new Float32Array(count * 2); // [life, maxLife]

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 0.5 + Math.random() * 2.5;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = Math.sin(angle) * radius;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 2;
    const speed = 0.5 + Math.random() * 1.5;
    velocities[i * 3] = Math.cos(angle + 1.2) * speed;
    velocities[i * 3 + 1] = Math.sin(angle + 1.2) * speed;
    velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
    lifetimes[i * 2] = Math.random() * 3;
    lifetimes[i * 2 + 1] = 2 + Math.random() * 3;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  const material = new THREE.PointsMaterial({
    color: 0xff2030,
    size: 0.04,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });

  return { geometry, positions, velocities, lifetimes, material };
}

/* ─── Main component ─── */
export default function CinematicIntro() {
  const [phase, setPhase] = useState<"idle" | "playing" | "exit" | "done">("idle");
  const mountRef = useRef<HTMLDivElement>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  const skip = useCallback(() => {
    if (phase === "done") return;
    setPhase("exit");
  }, [phase]);

  // Gate: once per session
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (sessionStorage.getItem(STORAGE_KEY)) {
      setPhase("done");
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      sessionStorage.setItem(STORAGE_KEY, "1");
      setPhase("done");
      return;
    }
    setPhase("playing");
  }, []);

  // Exit transition
  useEffect(() => {
    if (phase === "exit") {
      sessionStorage.setItem(STORAGE_KEY, "1");
      const t = setTimeout(() => setPhase("done"), 1200);
      return () => clearTimeout(t);
    }
  }, [phase]);

  // Three.js scene
  useEffect(() => {
    if (phase !== "playing") return;
    const container = mountRef.current;
    if (!container) return;

    // Check for WebGL
    const testCanvas = document.createElement("canvas");
    const gl = testCanvas.getContext("webgl2") || testCanvas.getContext("webgl");
    if (!gl) {
      sessionStorage.setItem(STORAGE_KEY, "1");
      setPhase("done");
      return;
    }

    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    // Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: dpr <= 1,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setSize(w, h);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.appendChild(renderer.domElement);

    // Scene
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x000000, 0.15);

    // Camera
    const camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 100);
    camera.position.set(0, 0, 6);
    camera.lookAt(0, 0, 0);

    // ── Portal vortex (shader plane) ──
    const portalGeo = new THREE.PlaneGeometry(10, 10, 1, 1);
    const portalMat = new THREE.ShaderMaterial({
      vertexShader: portalVertexShader,
      fragmentShader: portalFragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0 },
        uCollapse: { value: 0 },
      },
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const portal = new THREE.Mesh(portalGeo, portalMat);
    portal.position.z = -3;
    scene.add(portal);

    // Second portal layer for depth
    const portalGeo2 = new THREE.PlaneGeometry(8, 8, 1, 1);
    const portalMat2 = portalMat.clone();
    portalMat2.uniforms = {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uCollapse: { value: 0 },
    };
    const portal2 = new THREE.Mesh(portalGeo2, portalMat2);
    portal2.position.z = -5;
    portal2.rotation.z = Math.PI * 0.25;
    scene.add(portal2);

    // Third deep layer
    const portalGeo3 = new THREE.PlaneGeometry(14, 14, 1, 1);
    const portalMat3 = portalMat.clone();
    portalMat3.uniforms = {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uCollapse: { value: 0 },
    };
    const portal3 = new THREE.Mesh(portalGeo3, portalMat3);
    portal3.position.z = -8;
    portal3.rotation.z = Math.PI * 0.5;
    scene.add(portal3);

    // ── KNC Emblem ──
    const extrudeOpts: THREE.ExtrudeGeometryOptions = {
      depth: D,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.018,
      bevelSegments: 2,
      curveSegments: 1,
    };

    const emblemMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#8a7e84"),
      metalness: 0.95,
      roughness: 0.22,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
      envMapIntensity: 2.5,
      emissive: new THREE.Color("#ff1020"),
      emissiveIntensity: 0.3,
    });

    const emblemGroup = new THREE.Group();

    // K
    const kGeos = kShapes().map((s) => new THREE.ExtrudeGeometry(s, extrudeOpts));
    const kGroup = new THREE.Group();
    kGeos.forEach((g) => {
      const m = new THREE.Mesh(g, emblemMat);
      kGroup.add(m);
    });
    const kW = 1.05;

    // N
    const nGeos = nShapes().map((s) => new THREE.ExtrudeGeometry(s, extrudeOpts));
    const nGroup = new THREE.Group();
    nGeos.forEach((g) => {
      const m = new THREE.Mesh(g, emblemMat);
      nGroup.add(m);
    });
    const nW = 1.0;

    // C
    const cGeo = new THREE.ExtrudeGeometry(cShape(), extrudeOpts);
    const cMesh = new THREE.Mesh(cGeo, emblemMat);
    const cW = 0.88;

    const gap = 0.18;
    const totalW = kW + nW + cW + gap * 2;
    let xOff = -totalW / 2;

    kGroup.position.x = xOff;
    kGroup.position.y = -H / 2;
    emblemGroup.add(kGroup);
    xOff += kW + gap;

    nGroup.position.x = xOff;
    nGroup.position.y = -H / 2;
    emblemGroup.add(nGroup);
    xOff += nW + gap;

    cMesh.position.x = xOff;
    cMesh.position.y = -H / 2;
    emblemGroup.add(cMesh);

    emblemGroup.position.z = 1;
    emblemGroup.scale.setScalar(0);
    scene.add(emblemGroup);

    // ── "CREATIVE TECHNOLOGY" text as small plane ──
    const ctCanvas = document.createElement("canvas");
    ctCanvas.width = 512;
    ctCanvas.height = 64;
    const ctCtx = ctCanvas.getContext("2d")!;
    ctCtx.clearRect(0, 0, 512, 64);
    ctCtx.fillStyle = "#ff2030";
    ctCtx.font = "300 22px 'Instrument Serif', serif";
    ctCtx.textAlign = "center";
    ctCtx.textBaseline = "middle";
    ctCtx.letterSpacing = "8px";
    ctCtx.fillText("CREATIVE TECHNOLOGY", 256, 32);
    const ctTexture = new THREE.CanvasTexture(ctCanvas);
    ctTexture.colorSpace = THREE.SRGBColorSpace;
    const ctMat = new THREE.MeshBasicMaterial({
      map: ctTexture,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const ctPlane = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.4), ctMat);
    ctPlane.position.set(0, -1.2, 1.1);
    ctPlane.material.opacity = 0;
    scene.add(ctPlane);

    // ── Lighting ──
    const ambLight = new THREE.AmbientLight(0x1a0a10, 0.5);
    scene.add(ambLight);

    const keyLight = new THREE.DirectionalLight(0xffeedd, 2.0);
    keyLight.position.set(3, 4, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xff2030, 1.5);
    rimLight.position.set(-3, -1, 3);
    scene.add(rimLight);

    const pointLight = new THREE.PointLight(0xff2030, 8, 15);
    pointLight.position.set(0, 0, 2);
    scene.add(pointLight);

    const backLight = new THREE.PointLight(0xff0515, 5, 20);
    backLight.position.set(0, 0, -4);
    scene.add(backLight);

    // ── Environment map (procedural) ──
    const pmremGen = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0a0005);
    const envLight1 = new THREE.DirectionalLight(0xff2030, 2);
    envLight1.position.set(1, 2, 3);
    envScene.add(envLight1);
    const envLight2 = new THREE.DirectionalLight(0xffeedd, 1);
    envLight2.position.set(-2, -1, 1);
    envScene.add(envLight2);
    const envRT = pmremGen.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    pmremGen.dispose();

    // ── Particles ──
    const particleCount = 200;
    const particles = createParticleSystem(particleCount);
    const points = new THREE.Points(particles.geometry, particles.material);
    scene.add(points);

    // ── Vortex ring meshes (rotating ring geometry) ──
    const ringGroup = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const ringGeo = new THREE.TorusGeometry(2.5 + i * 0.8, 0.02, 8, 64);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xff2030,
        transparent: true,
        opacity: 0.3 - i * 0.08,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI * 0.5 + i * 0.2;
      ringGroup.add(ring);
    }
    ringGroup.position.z = -2;
    scene.add(ringGroup);

    // ── Animation ──
    const startTime = performance.now();
    let animFrame = 0;
    let disposed = false;

    const animate = () => {
      if (disposed) return;
      animFrame = requestAnimationFrame(animate);

      const now = performance.now();
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / TOTAL_DURATION, 1);
      const t = elapsed * 0.001;

      // Phase timings
      const portalOpen = smoothstep(0, 0.2, progress);
      const emblemIn = smoothstep(0.15, 0.4, progress);
      const emblemHold = 1 - smoothstep(0.7, 0.85, progress);
      const cameraMove = smoothstep(0.75, 1.0, progress);
      const portalCollapse = smoothstep(0.8, 1.0, progress);
      const subtitleIn = smoothstep(0.35, 0.5, progress);
      const subtitleOut = 1 - smoothstep(0.65, 0.8, progress);

      // Portal shader uniforms
      const shaderTime = t * 0.8;
      portalMat.uniforms.uTime.value = shaderTime;
      portalMat.uniforms.uIntensity.value = portalOpen * (1 - portalCollapse * 0.7);
      portalMat.uniforms.uCollapse.value = portalCollapse;

      portalMat2.uniforms.uTime.value = shaderTime * 1.3 + 1.0;
      portalMat2.uniforms.uIntensity.value = portalOpen * 0.6 * (1 - portalCollapse * 0.7);
      portalMat2.uniforms.uCollapse.value = portalCollapse;

      portalMat3.uniforms.uTime.value = shaderTime * 0.7 + 2.0;
      portalMat3.uniforms.uIntensity.value = portalOpen * 0.35 * (1 - portalCollapse * 0.7);
      portalMat3.uniforms.uCollapse.value = portalCollapse;

      // Portal rotation
      portal.rotation.z = t * 0.15;
      portal2.rotation.z = -t * 0.1 + Math.PI * 0.25;
      portal3.rotation.z = t * 0.08 + Math.PI * 0.5;

      // Ring rotation
      ringGroup.children.forEach((ring, i) => {
        ring.rotation.z = t * (0.3 + i * 0.15) * (i % 2 ? 1 : -1);
        (ring as THREE.Mesh).material = (ring as THREE.Mesh).material as THREE.MeshBasicMaterial;
        ((ring as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity =
          (0.3 - i * 0.08) * portalOpen * (1 - portalCollapse);
      });
      ringGroup.scale.setScalar(portalOpen * (1 + cameraMove * 2));

      // KNC Emblem animation
      const emblemScale = emblemIn * emblemHold * 1.0;
      emblemGroup.scale.setScalar(emblemScale);
      emblemGroup.rotation.y = Math.sin(t * 0.5) * 0.08;
      emblemGroup.rotation.x = Math.sin(t * 0.3) * 0.03;
      emblemGroup.position.z = 1 + Math.sin(t * 0.4) * 0.1 - cameraMove * 3;

      // Subtitle
      ctPlane.material.opacity = subtitleIn * subtitleOut;
      ctPlane.position.z = 1.1 - cameraMove * 3;

      // Emblem emissive pulse
      emblemMat.emissiveIntensity = 0.3 + Math.sin(t * 2) * 0.15 + portalOpen * 0.4;

      // Camera: starts at z=6, pushes into portal at the end
      camera.position.z = 6 - cameraMove * 10;
      camera.position.y = Math.sin(t * 0.2) * 0.05;
      camera.position.x = Math.sin(t * 0.15) * 0.05;
      camera.lookAt(0, 0, camera.position.z - 5);

      // Point light pulse
      pointLight.intensity = 8 + Math.sin(t * 3) * 2 * portalOpen;

      // Update particles
      const posAttr = particles.geometry.getAttribute("position") as THREE.BufferAttribute;
      const posArr = posAttr.array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        particles.lifetimes[i * 2] += 0.016;
        if (particles.lifetimes[i * 2] > particles.lifetimes[i * 2 + 1]) {
          // Reset particle
          const angle = Math.random() * Math.PI * 2;
          const radius = 0.5 + Math.random() * 2.5;
          posArr[i * 3] = Math.cos(angle) * radius;
          posArr[i * 3 + 1] = Math.sin(angle) * radius;
          posArr[i * 3 + 2] = (Math.random() - 0.5) * 2;
          particles.lifetimes[i * 2] = 0;
        }

        // Spiral motion
        const px = posArr[i * 3];
        const py = posArr[i * 3 + 1];
        const angle = Math.atan2(py, px);
        const dist = Math.sqrt(px * px + py * py);

        posArr[i * 3] += Math.cos(angle + 1.2) * 0.01 * portalOpen;
        posArr[i * 3 + 1] += Math.sin(angle + 1.2) * 0.01 * portalOpen;
        posArr[i * 3 + 2] += (Math.random() - 0.5) * 0.005;

        // Collapse inward
        if (progress > 0.8) {
          posArr[i * 3] *= 0.98;
          posArr[i * 3 + 1] *= 0.98;
        }
      }
      posAttr.needsUpdate = true;
      particles.material.opacity = 0.6 * portalOpen * (1 - portalCollapse);
      particles.material.size = 0.04 + portalOpen * 0.02;

      // Render
      renderer.render(scene, camera);

      // Auto-exit
      if (progress >= 1) {
        setPhase("exit");
      }
    };

    animate();

    // Resize handler
    const handleResize = () => {
      const nw = window.innerWidth;
      const nh = window.innerHeight;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener("resize", handleResize);

    // Cleanup
    const cleanup = () => {
      disposed = true;
      cancelAnimationFrame(animFrame);
      window.removeEventListener("resize", handleResize);

      // Dispose geometries and materials
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material?.dispose();
        }
        if (obj instanceof THREE.Points) {
          obj.geometry?.dispose();
          (obj.material as THREE.Material)?.dispose();
        }
      });

      envRT.texture.dispose();
      ctTexture.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };

    cleanupRef.current = cleanup;
    return cleanup;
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
