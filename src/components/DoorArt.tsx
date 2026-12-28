"use client";

import { useEffect, useRef } from "react";

/**
 * The "tap to enter" artwork, brought to life. The picture itself shows from the first frame
 * as a plain image; once three.js is ready a shader takes over and draws it again with depth:
 * a depth map (figure near, rocks in between, sky far) gives parallax with the finger or
 * cursor and a slow camera drift, the floating rocks and dark orbs bob on their own, the cloak
 * tails flutter, light sweeps the halo rings, the orb in his hand pulses, and smoke and stars
 * move over it all. The depth, figure and rock maps were cut from the picture ahead of time
 * (public/door/depth.png and items.png).
 */
const ART_W = 938;
const ART_H = 1087;

const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uArt;
uniform sampler2D uDepth;   // r: depth, g: figure, b: cloak flutter
uniform sampler2D uItems;   // r: rock or orb id, g: how much it moves
uniform sampler2D uBg;      // the picture, tiny and blurred, for the space around it
uniform vec2 uRes;
uniform vec4 uRect;         // where the picture sits: x, y (from the bottom), width, height, in canvas pixels
uniform float uTime;
uniform vec2 uMouse;
uniform float uOpen;

const vec2 ART = vec2(${ART_W}.0, ${ART_H}.0);

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = r * p * 2.02 + 7.3; a *= 0.5; }
  return v;
}
float angDiff(float a, float b) { float d = mod(a - b + 3.14159265, 6.2831853) - 3.14159265; return d; }

void main() {
  vec2 frag = gl_FragCoord.xy;
  float t = uTime;

  // picture coordinates, 0..1 with y down
  vec2 uv = (frag - uRect.xy) / uRect.zw;
  uv.y = 1.0 - uv.y;

  // when the door opens, the view rushes in toward the orb in his hand
  vec2 orbUv = vec2(295.0, 215.0) / ART;
  float z = uOpen * uOpen;
  uv = orbUv + (uv - orbUv) / (1.0 + z * 3.0);

  // camera: follows the finger or cursor, and drifts on its own
  vec2 cam = uMouse * 0.02 + vec2(sin(t * 0.13), sin(t * 0.097)) * 0.008;

  // parallax from the depth map (two steps, so edges hold together)
  float dep = texture2D(uDepth, uv).r;
  vec2 p = uv - cam * (dep - 0.35);
  dep = texture2D(uDepth, p).r;
  p = uv - cam * (dep - 0.35);

  // floating rocks bob and the dark orbs circle, each at its own pace
  vec2 it = texture2D(uItems, p).rg;
  float id = floor(it.r * 32.0 + 0.5) - 1.0;
  if (id >= 0.0 && it.g > 0.01) {
    float ph = id * 1.913;
    vec2 off;
    if (id >= 15.5) off = vec2(cos(t * 0.6 + ph), sin(t * 0.6 + ph)) * 5.0;
    else off = vec2(sin(t * 0.37 + ph) * 1.5, sin(t * (0.55 + fract(id * 0.37) * 0.5) + ph) * 9.0);
    p -= off / ART * it.g;
  }

  // the tails of the cloak flutter in the wind
  float fl = texture2D(uDepth, p).b;
  p.x += sin(p.y * 38.0 - t * 2.4 + p.x * 9.0) * 0.0032 * fl;
  p.y += sin(p.x * 26.0 - t * 1.9) * 0.0018 * fl;

  vec3 col = texture2D(uArt, p).rgb;
  float fig = texture2D(uDepth, p).g;
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  vec2 q = p * ART;

  // halo: a glint runs round the outer ring, another the other way round the inner ring
  vec2 hc = q - vec2(460.0, 96.0);
  float r = length(hc);
  float a = atan(hc.y, hc.x);
  float outer = smoothstep(150.0, 168.0, r) * (1.0 - smoothstep(198.0, 214.0, r));
  float g1 = exp(-pow(angDiff(a, t * 0.45) / 0.32, 2.0)) + 0.6 * exp(-pow(angDiff(a, t * 0.45 + 3.1416) / 0.22, 2.0));
  vec2 ic = q - vec2(470.0, 92.0);
  float ri = length(ic);
  float inner = smoothstep(58.0, 68.0, ri) * (1.0 - smoothstep(84.0, 94.0, ri));
  float g2 = exp(-pow(angDiff(atan(ic.y, ic.x), -t * 0.7) / 0.4, 2.0));
  float bright = smoothstep(0.3, 0.75, lum) * (1.0 - fig);
  col += vec3(0.78, 0.7, 1.0) * (g1 * outer + g2 * inner) * bright * 1.05;
  // the four-point star breathes
  float star = smoothstep(0.62, 0.95, lum) * (1.0 - fig) * exp(-dot(ic, ic) / (130.0 * 130.0));
  col += col * star * (0.18 + 0.18 * sin(t * 1.6));

  // the orb in his hand: pulsing glow, energy turning inside, a shock ring, orbiting sparks
  vec2 oc = q - vec2(295.0, 215.0);
  float od = length(oc);
  float pulse = 0.5 + 0.5 * sin(t * 2.2);
  col += vec3(0.55, 0.38, 1.0) * exp(-max(od - 40.0, 0.0) / 26.0) * (0.2 + 0.35 * pulse) * step(38.0, od);
  float cs = cos(t * 0.8), sn = sin(t * 0.8);
  vec2 ro = mat2(cs, -sn, sn, cs) * oc / 16.0;
  float veins = pow(fbm(ro + vec2(t * 0.3, 0.0)), 3.0);
  col += vec3(0.6, 0.42, 1.0) * veins * 1.6 * (1.0 - smoothstep(36.0, 42.0, od)) * (0.6 + 0.4 * pulse);
  float wave = fract(t / 3.2);
  float ringR = 42.0 + wave * 90.0;
  col += vec3(0.7, 0.55, 1.0) * exp(-pow((od - ringR) / 3.0, 2.0)) * (1.0 - wave) * 0.6 * (1.0 - fig * step(44.0, od));
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float ang = t * 1.3 + fi * 1.0472;
    vec2 sp = vec2(cos(ang) * 74.0, sin(ang) * 18.0);
    sp = mat2(0.97, -0.24, 0.24, 0.97) * sp;
    float behind = step(sin(ang), 0.0) * (1.0 - smoothstep(38.0, 44.0, od));
    float s = exp(-dot(oc - sp, oc - sp) / 6.0) * (1.0 - behind);
    col += vec3(0.85, 0.75, 1.0) * s * 1.4;
  }

  // a slow sheen sweeps across the white trims and light ribbons
  float sweep = dot(q, normalize(vec2(1.0, 0.55)));
  float band = exp(-pow((sweep - (mod(t * 300.0, 2600.0) - 500.0)) / 80.0, 2.0));
  col += vec3(0.72, 0.62, 1.0) * band * smoothstep(0.5, 0.92, lum) * 0.65;

  // stars twinkle in the dark sky
  vec2 cell = floor(q / 16.0);
  float h = hash(cell);
  vec2 spos = (cell + 0.2 + 0.6 * vec2(hash(cell + 3.1), hash(cell + 7.7))) * 16.0;
  float sky = (1.0 - fig) * (1.0 - smoothstep(0.12, 0.3, lum)) * (1.0 - smoothstep(420.0, 620.0, q.y));
  float tw = pow(max(0.0, sin(t * (0.8 + h * 2.5) + h * 40.0)), 8.0);
  col += vec3(0.88, 0.84, 1.0) * step(0.9, h) * exp(-dot(q - spos, q - spos) / 1.4) * tw * sky * 1.6;

  // outside the picture (wide screens): dark violet sky, and the picture's edges fade into it
  float ex = smoothstep(0.0, 0.14, p.x) * smoothstep(0.0, 0.14, 1.0 - p.x) * step(0.0, p.y) * step(p.y, 1.0);
  vec2 s = frag / uRes;
  float A = uRes.x / uRes.y;
  vec2 bu = A > ART.x / ART.y ? vec2(s.x, 0.5 + (0.5 - s.y) * (ART.x / ART.y) / A) : vec2(0.5 + (s.x - 0.5) * A / (ART.x / ART.y), 1.0 - s.y);
  vec3 bg = texture2D(uBg, bu + cam * 0.3).rgb * 0.42;
  col = mix(bg, col, ex);

  // smoke drifts across everything, thicker low down
  vec2 sp = frag / uRes.y;
  float n = fbm(sp * 2.4 + vec2(t * 0.035, t * 0.012) + cam * 4.0);
  float smoke = smoothstep(0.42, 0.85, n) * (0.25 + 0.55 * smoothstep(0.65, 0.0, frag.y / uRes.y));
  col = mix(col, vec3(0.62, 0.54, 0.86) * (0.45 + 0.6 * n), smoke * 0.26 * (1.0 - fig * 0.55));
  float n2 = fbm(sp * 1.2 - vec2(t * 0.06, -t * 0.01) + cam * 9.0);
  col = mix(col, vec3(0.5, 0.42, 0.75), smoothstep(0.55, 0.9, n2) * 0.12 * smoothstep(0.5, 0.0, frag.y / uRes.y));

  // dust and sparks drift up through the whole screen
  vec2 dp = frag / uRes.y * 900.0;
  for (int k = 0; k < 2; k++) {
    float fk = float(k);
    float sz = 46.0 + fk * 30.0;
    vec2 g = dp + vec2(sin(t * 0.3 + fk) * 20.0, -t * (22.0 + fk * 14.0));
    vec2 c = floor(g / sz);
    float hh = hash(c + fk * 13.0);
    vec2 pp = (c + 0.15 + 0.7 * vec2(hash(c + 1.3 + fk), hash(c + 5.1 + fk))) * sz;
    float tw2 = 0.5 + 0.5 * sin(t * (1.0 + hh * 2.0) + hh * 30.0);
    float d2 = dot(g - pp, g - pp);
    col += vec3(0.75, 0.62, 1.0) * step(0.72, hh) * exp(-d2 / (1.2 + fk * 1.6)) * tw2 * (0.55 + fk * 0.35);
  }

  // the flash as the door opens
  col += vec3(0.62, 0.48, 1.0) * uOpen * 0.85;

  // vignette and a little grain
  vec2 v = frag / uRes - 0.5;
  col *= 1.0 - dot(v, v) * 0.7;
  col += (hash(frag + fract(t) * 100.0) - 0.5) * 0.02;
  gl_FragColor = vec4(max(col, 0.0), 1.0);
}
`;

export default function DoorArt({ open }: { open: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const openRef = useRef(open);
  useEffect(() => {
    openRef.current = open;
  }, [open]);

  useEffect(() => {
    const el = host.current;
    const pic = img.current;
    if (!el || !pic) return;
    let disposed = false;
    let cleanup = () => {};
    // ?gldebug shows, in a corner, whether the animated version is running (for testing)
    const note = (msg: string) => {
      if (!location.search.includes("gldebug")) return;
      const d = document.createElement("div");
      d.textContent = msg;
      d.style.cssText = "position:absolute;right:8px;bottom:8px;font:12px monospace;color:#fff;background:#000;padding:2px 6px;z-index:5";
      el.appendChild(d);
    };

    import("three").then(async (THREE) => {
      if (disposed) return;
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "high-performance" });
      } catch {
        note("gl: none");
        return; // no WebGL: the still picture stays
      }
      const loader = new THREE.TextureLoader();
      const load = (src: string) =>
        new Promise<InstanceType<typeof THREE.Texture>>((res, rej) => loader.load(src, res, undefined, rej));
      let tex: InstanceType<typeof THREE.Texture>[];
      try {
        tex = await Promise.all([load("/door/art.webp"), load("/door/depth.png"), load("/door/items.png"), load("/door/bg.webp")]);
      } catch {
        note("gl: textures failed");
        renderer.dispose();
        return;
      }
      if (disposed) {
        tex.forEach((x) => x.dispose());
        renderer.dispose();
        return;
      }
      for (const x of tex) {
        x.colorSpace = THREE.NoColorSpace; // colours pass straight through, as in the picture
        x.generateMipmaps = false;
        x.flipY = false; // the shader reads the picture top-down
        x.minFilter = THREE.LinearFilter;
        x.wrapS = x.wrapT = THREE.ClampToEdgeWrapping;
      }

      const canvas = renderer.domElement;
      canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity 700ms ease";
      el.appendChild(canvas);

      const uniforms = {
        uArt: { value: tex[0] },
        uDepth: { value: tex[1] },
        uItems: { value: tex[2] },
        uBg: { value: tex[3] },
        uRes: { value: new THREE.Vector2(1, 1) },
        uRect: { value: new THREE.Vector4(0, 0, 1, 1) },
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2() },
        uOpen: { value: 0 },
      };
      const material = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: "void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }",
        fragmentShader: FRAG,
        depthTest: false,
        depthWrite: false,
      });
      // If the shader can't compile on this device, keep the still picture rather than a black screen
      let broken = false;
      renderer.debug.onShaderError = () => {
        broken = true;
      };
      const geometry = new THREE.PlaneGeometry(2, 2);
      const scene = new THREE.Scene();
      scene.add(new THREE.Mesh(geometry, material));
      const camera = new THREE.Camera();

      let scale = 1;
      const resize = () => {
        const w = el.clientWidth;
        const h = el.clientHeight;
        // The picture is 1087 pixels tall, so drawing much finer than that adds nothing
        scale = Math.min(window.devicePixelRatio || 1, 2, 1300 / Math.max(h, 1));
        renderer.setPixelRatio(scale);
        renderer.setSize(w, h, false);
        uniforms.uRes.value.set(w * scale, h * scale);
        const r = pic.getBoundingClientRect();
        const box = el.getBoundingClientRect();
        uniforms.uRect.value.set((r.left - box.left) * scale, (box.bottom - r.bottom) * scale, r.width * scale, r.height * scale);
      };
      resize();
      window.addEventListener("resize", resize);

      const m = { x: 0, y: 0, tx: 0, ty: 0 };
      const onMove = (e: PointerEvent) => {
        m.tx = (e.clientX / window.innerWidth - 0.5) * 2;
        m.ty = (e.clientY / window.innerHeight - 0.5) * 2;
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      // phones: tilt leans the scene the same way a finger would
      const onTilt = (e: DeviceOrientationEvent) => {
        if (e.gamma == null || e.beta == null) return;
        m.tx = Math.max(-1, Math.min(1, e.gamma / 25));
        m.ty = Math.max(-1, Math.min(1, (e.beta - 45) / 25));
      };
      window.addEventListener("deviceorientation", onTilt, { passive: true });

      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let raf = 0;
      let first = true;
      const start = performance.now();
      const frame = (now: number) => {
        uniforms.uTime.value = still ? 0 : (now - start) / 1000;
        m.x += (m.tx - m.x) * 0.05;
        m.y += (m.ty - m.y) * 0.05;
        uniforms.uMouse.value.set(m.x, m.y);
        const target = openRef.current ? 1 : 0;
        uniforms.uOpen.value += (target - uniforms.uOpen.value) * 0.06;
        renderer.render(scene, camera);
        if (broken) {
          note("gl: shader failed");
          canvas.remove();
          return;
        }
        if (first) {
          first = false;
          canvas.style.opacity = "1";
          note("gl: on");
        }
        if ((!still || openRef.current) && !document.hidden) raf = requestAnimationFrame(frame);
      };
      const onVisible = () => {
        cancelAnimationFrame(raf);
        if (!document.hidden) raf = requestAnimationFrame(frame);
      };
      document.addEventListener("visibilitychange", onVisible);
      raf = requestAnimationFrame(frame);

      cleanup = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("resize", resize);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("deviceorientation", onTilt);
        document.removeEventListener("visibilitychange", onVisible);
        geometry.dispose();
        material.dispose();
        tex.forEach((x) => x.dispose());
        renderer.dispose();
        canvas.remove();
      };
    });

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return (
    <div aria-hidden className="door-art pointer-events-none absolute inset-0 overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element -- shown on the first frame, then drawn again by the shader */}
      <img ref={img} src="/door/art.webp" alt="" width={ART_W} height={ART_H} fetchPriority="high" decoding="async" className="da-img" />
      <div ref={host} className="absolute inset-0" />
      <div className="da-scrim absolute inset-0" />
    </div>
  );
}
