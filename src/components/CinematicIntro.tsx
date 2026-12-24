"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { appState, markIntroPlayed, SCENE_READY_EVENT, setIntro, shouldPlayIntro } from "@/lib/state";

const DURATION = 7.5; // seconds
const FADE_MS = 1000;
const SCENE_WAIT_MS = 4000;
const TUNNEL_DEPTH = 16;
const PORTAL_RADIUS = 3.1;
const ARMS = 6;
const TWIST = Math.PI * 3.4;

/** Quintic ease: zero velocity and acceleration at both ends, so phases blend without a visible kick. */
function ease(a: number, b: number, t: number) {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * x * (x * (x * 6 - 15) + 10);
}

/* ─── Particles: a spiral galaxy that folds into the dimensional tunnel, entirely on the GPU ─── */
const particleVS = /* glsl */ `
  #define TAU 6.28318530718
  attribute vec2 aRand;
  uniform float uTime, uOpen, uMorph, uFade, uSize;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float arm = floor(position.y * ${ARMS}.0) / ${ARMS}.0 * TAU;
    float scatter = (aRand.x + aRand.y - 1.0);

    // galaxy: a tilted disc, inner orbits faster than outer ones
    float gr = 0.12 + pow(position.x, 0.7) * 3.3;
    float ga = arm + gr * 1.5 + scatter * 0.55 + uTime * 1.1 / (gr + 0.6);
    vec3 galaxy = vec3(cos(ga) * gr, sin(ga) * gr, (position.z - 0.5) * 0.35 / (0.5 + gr));
    float c = cos(-1.12), s = sin(-1.12);
    galaxy.yz = mat2(c, s, -s, c) * galaxy.yz;

    // tunnel: every particle falls down the throat and re-enters at the mouth
    float life = fract(position.x + uTime * (0.035 + aRand.y * 0.03));
    float wall = ${PORTAL_RADIUS.toFixed(2)} * (1.0 - 0.72 * pow(life, 0.75)) + (position.z - 0.5) * 0.75 * (1.0 - life);
    float ta = arm + life * ${TWIST.toFixed(3)} + scatter * 0.26 + uTime * 0.45;
    vec3 tunnel = vec3(cos(ta) * wall, sin(ta) * wall, 1.0 - life * ${(TUNNEL_DEPTH + 1).toFixed(1)});

    float delay = position.x * 0.45;
    float m = smoothstep(delay, delay + 0.55, uMorph);
    float open = smoothstep(delay, delay + 0.55, uOpen);
    vec3 p = mix(galaxy, tunnel, m) * mix(0.02, 1.0, open);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float dist = max(-mv.z, 0.2);
    gl_PointSize = clamp(uSize * (0.5 + aRand.x * aRand.x * 1.3) / dist, 1.0, uSize * 0.45);

    float ends = smoothstep(0.0, 0.07, life) * (1.0 - smoothstep(0.8, 1.0, life));
    float heat = mix(1.0 - smoothstep(0.0, 1.8, gr), 0.35 * (1.0 - life), m);
    heat = max(heat, step(0.955, aRand.y) * 0.9);
    vColor = mix(vec3(0.85, 0.035, 0.08), vec3(1.0, 0.55, 0.36), heat);
    vAlpha = open * mix(0.8, ends, m) * uFade * smoothstep(0.2, 1.4, dist);
  }
`;

const particleFS = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = max(0.0, 1.0 - d);
    gl_FragColor = vec4(vColor, a * a * vAlpha);
  }
`;

/* ─── Energy ribbons twisting down the tunnel ─── */
const ribbonVS = /* glsl */ `
  varying float vDepth;
  void main() {
    vDepth = uv.x;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const ribbonFS = /* glsl */ `
  uniform float uTime, uReveal, uFade;
  varying float vDepth;
  void main() {
    float shown = smoothstep(1.0 - uReveal, 1.15 - uReveal, vDepth);
    float pulse = pow(sin(vDepth * 22.0 - uTime * 4.0) * 0.5 + 0.5, 3.0);
    float ends = smoothstep(0.0, 0.12, vDepth) * (1.0 - smoothstep(0.75, 1.0, vDepth));
    gl_FragColor = vec4(mix(vec3(0.7, 0.02, 0.06), vec3(1.0, 0.3, 0.2), pulse), (0.12 + pulse * 0.5) * shown * ends * uFade);
  }
`;

function ribbonGeometry(index: number, segments: number) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    const a = (index / ARMS) * Math.PI * 2 + t * TWIST;
    const r = PORTAL_RADIUS * (1 - 0.72 * Math.pow(t, 0.75));
    pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 1 - t * (TUNNEL_DEPTH + 1)));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), segments, 0.022, 4, false);
}

/* ─── KNC emblem ─── */
const LETTER_H = 1.6;
const STROKE = 0.26;
const polygon = (pts: [number, number][]) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));

const letterK = () =>
  polygon([[0, 0], [STROKE, 0], [STROKE, 0.5], [0.42, 0.7], [0.72, 0], [1.04, 0], [0.61, 0.93], [1.02, 1.6], [0.69, 1.6], [STROKE, 0.9], [STROKE, 1.6], [0, 1.6]]);
const letterN = () =>
  polygon([[0, 0], [STROKE, 0], [STROKE, 1.05], [0.78, 0], [1.04, 0], [1.04, 1.6], [0.78, 1.6], [0.78, 0.55], [STROKE, 1.6], [0, 1.6]]);
function letterC() {
  const r = LETTER_H / 2, gap = Math.PI * 0.27;
  const s = new THREE.Shape();
  s.absarc(r, r, r, gap, Math.PI * 2 - gap, false);
  s.absarc(r, r, r - STROKE, Math.PI * 2 - gap, gap, true);
  s.closePath();
  return s;
}

/** Softbox studio so the metal has something to reflect. */
function studioEnvironment(renderer: THREE.WebGLRenderer) {
  const studio = new THREE.Scene();
  const box = new THREE.PlaneGeometry(1, 1);
  const panel = (rgb: [number, number, number], pos: [number, number, number], w: number, h: number) => {
    const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(...rgb), side: THREE.DoubleSide }));
    m.position.set(...pos);
    m.scale.set(w, h, 1);
    m.lookAt(0, 0, 0);
    studio.add(m);
  };
  panel([9, 8.4, 8], [0, 6, 4], 9, 2);
  panel([5, 4.6, 4.4], [-5, 1, 6], 1.6, 7);
  panel([9, 0.5, 0.8], [6, -1, 3], 2.5, 8);
  panel([6, 0.3, 0.5], [0, -6, 3], 9, 2);
  panel([1.2, 1.1, 1.15], [2, 1, 8], 5, 3);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(studio, 0.03);
  pmrem.dispose();
  box.dispose();
  studio.traverse((o) => o instanceof THREE.Mesh && o.material.dispose());
  return target;
}

export default function CinematicIntro() {
  const [phase, setPhase] = useState<"idle" | "playing" | "exit" | "done">("idle");
  const mount = useRef<HTMLDivElement>(null);
  const subtitle = useRef<HTMLParagraphElement>(null);

  // Wait for the homepage scene to compile its shaders first: that work would freeze the intro.
  useEffect(() => {
    if (!shouldPlayIntro()) {
      setIntro("done");
      return;
    }
    const start = () => {
      clearTimeout(timer);
      window.removeEventListener(SCENE_READY_EVENT, start);
      if (shouldPlayIntro()) setPhase("playing");
    };
    const timer = setTimeout(start, appState.sceneReady ? 0 : SCENE_WAIT_MS);
    window.addEventListener(SCENE_READY_EVENT, start);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(SCENE_READY_EVENT, start);
    };
  }, []);

  useEffect(() => {
    if (phase === "playing") setIntro("playing");
    if (phase !== "exit") return;
    markIntroPlayed();
    setIntro("done");
    const t = setTimeout(() => setPhase("done"), FADE_MS);
    return () => clearTimeout(t);
  }, [phase]);

  const active = phase === "playing" || phase === "exit";
  const stopped = useRef(false);
  useEffect(() => {
    stopped.current = phase === "exit";
  }, [phase]);

  useEffect(() => {
    const el = mount.current;
    if (!active || !el) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance", stencil: false });
    } catch {
      const id = requestAnimationFrame(() => setPhase("exit"));
      return () => cancelAnimationFrame(id);
    }
    const mobile = window.innerWidth < 768;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 60);
    const disposables: { dispose(): void }[] = [];
    const own = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);

    const vortex = new THREE.Group();
    scene.add(vortex);

    const count = mobile ? 20000 : 42000;
    const seeds = new Float32Array(count * 3).map(() => Math.random());
    const rand = new Float32Array(count * 2).map(() => Math.random());
    const pGeo = own(new THREE.BufferGeometry());
    pGeo.setAttribute("position", new THREE.BufferAttribute(seeds, 3));
    pGeo.setAttribute("aRand", new THREE.BufferAttribute(rand, 2));
    const pMat = own(
      new THREE.ShaderMaterial({
        vertexShader: particleVS,
        fragmentShader: particleFS,
        uniforms: { uTime: { value: 0 }, uOpen: { value: 0 }, uMorph: { value: 0 }, uFade: { value: 1 }, uSize: { value: 1 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    const points = new THREE.Points(pGeo, pMat);
    points.frustumCulled = false;
    vortex.add(points);

    const rMat = own(
      new THREE.ShaderMaterial({
        vertexShader: ribbonVS,
        fragmentShader: ribbonFS,
        uniforms: { uTime: { value: 0 }, uReveal: { value: 0 }, uFade: { value: 1 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    const ribbons = new THREE.Group();
    for (let i = 0; i < ARMS; i++) ribbons.add(new THREE.Mesh(own(ribbonGeometry(i, mobile ? 90 : 140)), rMat));
    vortex.add(ribbons);

    const env = own(studioEnvironment(renderer));
    const metal = own(
      new THREE.MeshPhysicalMaterial({
        color: "#d8d0d2",
        metalness: 1,
        roughness: 0.2,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        envMap: env.texture,
        envMapIntensity: 1.1,
      }),
    );
    const emblem = new THREE.Group();
    let x = 0;
    for (const [shape, width] of [[letterK(), 1.04], [letterN(), 1.04], [letterC(), 1.33]] as const) {
      const geo = own(
        new THREE.ExtrudeGeometry(shape, { depth: 0.24, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.025, bevelSegments: 3, curveSegments: 40 }),
      );
      const letter = new THREE.Mesh(geo, metal);
      letter.position.set(x, -LETTER_H / 2, -0.12);
      emblem.add(letter);
      x += width + 0.2;
    }
    const emblemWidth = x - 0.2;
    emblem.children.forEach((c) => (c.position.x -= emblemWidth / 2));
    scene.add(emblem);

    let emblemFit = 1;
    const resize = () => {
      const w = window.innerWidth, h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h);
      pMat.uniforms.uSize.value = h * dpr * 0.052;
      const visibleWidth = 2 * 6 * Math.tan(THREE.MathUtils.degToRad(25)) * camera.aspect;
      emblemFit = Math.min(0.85, (visibleWidth * 0.78) / emblemWidth);
      vortex.scale.setScalar(camera.aspect < 0.8 ? 0.82 : 1);
    };
    resize();
    window.addEventListener("resize", resize);

    const update = (time: number) => {
      const k = time / DURATION;
      const push = ease(0.68, 1, k);
      const fade = 1 - ease(0.88, 1, k);

      pMat.uniforms.uTime.value = time;
      pMat.uniforms.uOpen.value = ease(-0.06, 0.26, k);
      pMat.uniforms.uMorph.value = ease(0.18, 0.55, k);
      pMat.uniforms.uFade.value = fade;
      rMat.uniforms.uTime.value = time;
      rMat.uniforms.uReveal.value = ease(0.3, 0.62, k) * 1.15;
      rMat.uniforms.uFade.value = fade;
      ribbons.rotation.z = time * 0.45;

      const shown = ease(0.36, 0.56, k);
      const leave = ease(0.72, 0.9, k);
      emblem.visible = shown > 0.001 && leave < 0.999;
      emblem.scale.setScalar(Math.max(0.0001, emblemFit * shown * (1 - leave)));
      emblem.position.set(0, Math.sin(time * 0.9) * 0.04, 1 - (1 - shown) * 7 - leave * 9);
      emblem.rotation.set(Math.sin(time * 0.6) * 0.05, (1 - shown) * -2.4 + Math.sin(time * 0.8) * 0.22, 0);

      const text = ease(0.48, 0.6, k) * (1 - ease(0.68, 0.76, k));
      if (subtitle.current) subtitle.current.style.opacity = String(text);

      camera.position.set(Math.sin(time * 0.5) * 0.12, Math.cos(time * 0.4) * 0.1, 7 - push * 13);
      camera.rotation.z = push * 0.5;
    };

    let raf = 0, disposed = false, last = 0, time = 0, slow = 0, frames = 0;
    const loop = (now: number) => {
      if (disposed || stopped.current) return;
      raf = requestAnimationFrame(loop);
      const dt = (now - last) / 1000;
      last = now;
      // A dropped frame slows the film for an instant instead of making it jump.
      time += Math.min(dt, 1 / 20);
      update(time);
      renderer.render(scene, camera);

      slow += dt;
      if (++frames === 24) {
        if (slow / frames > 1 / 48 && dpr > 0.75) {
          dpr = Math.max(0.75, dpr - 0.25);
          resize();
        }
        slow = frames = 0;
      }
      if (time >= DURATION) setPhase("exit");
    };

    // Compile and upload everything before the clock starts.
    update(DURATION * 0.6);
    renderer.compileAsync(scene, camera).then(() => {
      if (disposed) return;
      renderer.render(scene, camera);
      update(0);
      renderer.render(scene, camera);
      raf = requestAnimationFrame((now) => {
        last = now;
        loop(now);
      });
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [active]);

  if (!active) return null;

  return (
    <div
      className="fixed inset-0 z-[200] bg-black"
      style={{
        opacity: phase === "exit" ? 0 : 1,
        transition: `opacity ${FADE_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`,
        pointerEvents: phase === "exit" ? "none" : "auto",
        willChange: "opacity",
      }}
    >
      <div ref={mount} className="absolute inset-0" />
      <p
        ref={subtitle}
        className="absolute inset-x-0 top-[64%] text-center font-mono text-[11px] uppercase tracking-[0.4em] text-bone/80"
        style={{ opacity: 0 }}
      >
        Creative Technology
      </p>
      {phase === "playing" && (
        <button
          onClick={() => setPhase("exit")}
          className="absolute bottom-8 right-8 z-10 rounded-full border border-bone/20 bg-black/70 px-5 py-2 font-mono text-xs uppercase tracking-[0.25em] text-bone/70 transition-colors hover:border-blood hover:text-bone"
        >
          Skip Intro
        </button>
      )}
    </div>
  );
}
