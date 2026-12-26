/* ---------------------------------------------------------------
 *  VOID EYE — original design: glowing iris, rotating segmented
 *  lens ring, counter-rotating tick dial; "awakens" into a
 *  logarithmic-spiral vortex iris.
 * ------------------------------------------------------------- */

export const eyeVertex = /* glsl */ `
  varying vec3 vLocal;
  varying vec3 vNormalV;
  varying vec3 vViewPos;
  void main() {
    vLocal = position;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vViewPos = mv.xyz;
    vNormalV = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mv;
  }
`;

export const eyeFragment = /* glsl */ `
  uniform float uTime;
  uniform float uSpin;
  uniform float uMorph;
  uniform float uReveal;
  uniform float uGlow;
  varying vec3 vLocal;
  varying vec3 vNormalV;
  varying vec3 vViewPos;

  #define TAU 6.28318530718

  float band(float x, float c, float w, float soft) {
    return 1.0 - smoothstep(w - soft, w, abs(x - c));
  }

  void main() {
    vec3 p = normalize(vLocal);
    float theta = acos(clamp(p.z, -1.0, 1.0));
    float phi = atan(p.y, p.x);
    float irisAng = 0.62 * uReveal + 0.0001;
    float r = theta / irisAng;          // 0 = pupil centre, 1 = iris edge

    vec3 V = normalize(-vViewPos);
    vec3 N = normalize(vNormalV);
    float ndv = max(dot(N, V), 0.0);
    float fres = pow(1.0 - ndv, 3.0);

    // --- sclera: obsidian with faint red veins + rim light
    float veins = smoothstep(0.93, 1.0, sin(phi * 23.0 + sin(theta * 9.0) * 2.0))
                * smoothstep(1.2, 3.0, r) * 0.3;
    vec3 col = vec3(0.004, 0.0012, 0.0016) + vec3(0.25, 0.0, 0.015) * veins;
    col += vec3(0.32, 0.01, 0.03) * fres;

    // --- iris base: hot core -> deep crimson edge, with fibres
    vec3 irisCol = mix(vec3(3.6, 0.28, 0.16), vec3(0.85, 0.04, 0.06), smoothstep(0.05, 1.0, r));
    float fib = 0.8 + 0.2 * sin(phi * 70.0 + sin(phi * 9.0 + uTime * 0.3) * 3.0);
    irisCol *= mix(1.0, fib, smoothstep(0.25, 0.9, r));
    irisCol *= uGlow;

    float black = 0.0;
    black = max(black, smoothstep(0.9, 0.94, r));                         // limbal ring
    float pupilR = mix(0.15, 0.11, uMorph);
    black = max(black, 1.0 - smoothstep(pupilR - 0.015, pupilR + 0.005, r)); // pupil

    // --- STATE A: lens rings
    float ringA = band(r, 0.38, 0.012, 0.006);
    float seg = step(0.2, fract((phi + uSpin) / TAU * 12.0));
    float ringB = band(r, 0.6, 0.04, 0.01) * seg;
    float ticks = step(0.72, fract((phi - uSpin * 0.6) / TAU * 40.0));
    float ringC = band(r, 0.78, 0.028, 0.006) * ticks;
    float patA = max(max(ringA, ringB), ringC);

    // --- STATE B: spiral vortex iris
    float lr = log(max(r, 0.001));
    float arms = sin(phi * 5.0 - lr * 6.5 - uSpin * 2.5);
    float spiral = smoothstep(0.5, 0.85, arms)
                 * smoothstep(0.17, 0.3, r) * (1.0 - smoothstep(0.84, 0.9, r));
    float inner = band(r, 0.23, 0.02, 0.008);
    float patB = max(spiral, inner);

    black = max(black, mix(patA, patB, uMorph));

    float inIris = 1.0 - smoothstep(0.98, 1.0, r);
    vec3 iris = mix(irisCol, vec3(0.0), clamp(black, 0.0, 1.0));
    col = mix(col, iris, inIris);

    // halo bleeding onto the sclera
    float halo = exp(-max(r - 1.0, 0.0) * 5.0) * (1.0 - inIris);
    col += vec3(0.9, 0.02, 0.03) * halo * 0.45 * uGlow * uReveal;

    // wet specular highlights
    vec3 L = normalize(vec3(-0.45, 0.55, 1.0));
    col += vec3(0.9) * pow(max(dot(N, normalize(L + V)), 0.0), 900.0);
    vec3 L2 = normalize(vec3(0.6, -0.3, 1.0));
    col += vec3(0.25) * pow(max(dot(N, normalize(L2 + V)), 0.0), 1400.0);

    gl_FragColor = vec4(col, 1.0);
  }
`;

/* Soft additive aura behind the eye */
export const auraVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const auraFragment = /* glsl */ `
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float a = pow(1.0 - smoothstep(0.0, 1.0, d), 2.2);
    gl_FragColor = vec4(vec3(1.6, 0.12, 0.14) * a * uOpacity, 1.0);
  }
`;

/* Logarithmic-spiral vortex backdrop */
export const vortexFragment = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform vec2 uCenter;
  varying vec2 vUv;
  void main() {
    vec2 uv = (vUv - 0.5) * 10.0 - uCenter;
    float r = length(uv);
    float a = atan(uv.y, uv.x);
    float lr = log(r + 0.0001);
    float s1 = sin(a * 3.0 + lr * 7.0 - uTime * 2.2);
    float s2 = sin(a * 5.0 + lr * 11.0 - uTime * 3.4 + 1.3);
    float b1 = smoothstep(0.35, 1.0, s1);
    float b2 = smoothstep(0.6, 1.0, s2);
    float bands = b1 * b1 + 0.5 * b2 * b2 * b2;
    float hole = smoothstep(0.08, 0.6, r);
    float fade = 1.0 - smoothstep(1.2, 4.6, r);
    vec3 c = mix(vec3(0.22, 0.01, 0.02), vec3(2.4, 0.32, 0.1), smoothstep(0.6, 1.4, bands));
    gl_FragColor = vec4(c * bands * hole * fade * uIntensity, 1.0);
  }
`;

/* One particle cloud: the hero's accretion disc, which re-forms into a new shape per section */
export const particlesVertex = /* glsl */ `
  #define TAU 6.28318530718
  uniform float uTime;
  uniform float uSuck;
  uniform float uPixelRatio;
  uniform float uSize;
  uniform float uClock;   // steady time for the shapes (uTime races with scroll speed)
  uniform float uFrom;    // shape ids, see shapes.ts
  uniform float uTo;
  uniform float uMix;
  uniform float uGlow;
  uniform float uHero;    // 0 hides the ring of embers in the hero
  uniform float uFit;
  uniform float uVel;     // -1..1 scroll speed
  uniform float uPulse;   // 0..1 after a tap
  uniform vec3 uOffset;
  attribute float aRadius;
  attribute float aAngle;
  attribute float aHeight;
  attribute float aScale;
  attribute float aRand;
  attribute float aExtra; // 1 = only used by the shapes, hidden in the disc
  attribute vec3 aSeed;
  attribute vec3 aBrain;
  varying vec3 vColor;
  varying float vAlpha;

  mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

  // xyz = position, w = heat
  vec4 shape(float id) {
    vec3 p;
    float heat = pow(aRand, 7.0);
    if (id < 1.5) {
      // globe drawn as rings of latitude
      float y = (floor(aSeed.x * 30.0) + 0.5) / 15.0 - 1.0;
      float a = aSeed.y * TAU;
      float r = 1.75 * (1.0 + 0.03 * sin(a * 5.0 + y * 7.0 + uClock));
      p = vec3(cos(a) * sqrt(1.0 - y * y), y, sin(a) * sqrt(1.0 - y * y)) * r;
      if (aSeed.z > 0.88) p *= 0.25 + aRand * 0.3;
      p.xz = rot(uClock * 0.22) * p.xz;
      p.xy = rot(0.35) * p.xy;
    } else if (id < 2.5) {
      // double helix with rungs
      float t = aSeed.x * 2.0 - 1.0;
      float strand = step(0.5, aSeed.y) * 2.0 - 1.0;
      float across = strand;
      if (aSeed.z > 0.72) {
        t = (floor(aSeed.x * 26.0) + 0.5) / 13.0 - 1.0;
        across = aSeed.y * 2.0 - 1.0;
      }
      float a = t * 6.5 + uClock * 0.5;
      p = vec3(cos(a) * across * 0.85, t * 3.0, sin(a) * across * 0.85);
      p += (vec3(aRand, fract(aRand * 17.3), fract(aRand * 91.7)) - 0.5) * 0.13;
      p.xy = rot(-0.38) * p.xy;
      heat = max(heat, 0.35 * step(aSeed.z, 0.72));
    } else if (id < 3.5) {
      // black hole: thin disc seen almost edge-on, plus the light bent over the top of the shadow
      float r = 1.0 + pow(aSeed.x, 1.7) * 2.1;
      float a = aSeed.y * TAU + uClock * 1.5 / pow(r, 1.5);
      if (aSeed.z > 0.68) {
        float hr = 0.98 + aRand * aRand * 0.34;
        float ha = aSeed.y * TAU + uClock * 0.5;
        p = vec3(cos(ha) * hr, sin(ha) * hr, -0.1);
        heat = max(heat, 0.75 * (1.0 - aRand));
      } else {
        p = vec3(cos(a) * r, (aRand - 0.5) * 0.05, sin(a) * r);
        p.yz = rot(0.24) * p.yz;
        heat = max(heat, 1.0 - smoothstep(1.0, 1.7, r));
      }
      p.xy = rot(0.2) * p.xy;
    } else if (id < 4.5) {
      // tunnel rushing past the camera
      float life = fract(aSeed.x + uClock * (0.03 + aRand * 0.02));
      float a = floor(aSeed.y * 5.0) / 5.0 * TAU + (aSeed.z - 0.5) * 0.8 + life * 7.0 + uClock * 0.15;
      float r = 2.7 - life * 1.5;
      p = vec3(cos(a) * r, sin(a) * r, 3.0 - life * 13.0);
    } else if (id < 5.5) {
      // tilted spiral galaxy
      float r = 0.1 + pow(aSeed.x, 0.75) * 2.8;
      float a = floor(aSeed.y * 3.0) / 3.0 * TAU + r * 1.5 + (aSeed.z + aRand - 1.0) * 0.75 - uClock * 0.16;
      p = vec3(cos(a) * r, (fract(aRand * 37.0) - 0.5) * 0.4 / (0.6 + r), sin(a) * r);
      p.yz = rot(0.62) * p.yz;
      p.xy = rot(-0.18) * p.xy;
      heat = max(heat, 1.0 - smoothstep(0.1, 1.1, r));
    } else {
      p = aBrain * 1.12;
      p.xz = rot(0.5 + sin(uClock * 0.25) * 0.7) * p.xz;
      // thoughts: bright pulses travelling through the folds
      heat = max(heat, pow(0.5 + 0.5 * sin(aBrain.x * 3.0 + aBrain.y * 2.0 - uClock * 1.8), 14.0));
    }
    return vec4(p, heat);
  }

  void place(float id, vec4 discView, vec3 discCol, float discAlpha, out vec3 view, out vec3 col, out float alpha, out float size) {
    if (id < 0.5) {
      view = discView.xyz;
      col = discCol;
      alpha = discAlpha * (1.0 - aExtra) * uHero;
      size = 1.0;
      return;
    }
    vec4 s = shape(id);
    // breathing, a ripple on every tap, and a loose trail while the page is moving
    float d = length(s.xyz);
    s.xyz *= 1.0 + 0.035 * sin(uClock * 1.1 - d * 2.2) + uPulse * (0.12 + 0.3 * aRand) * (0.5 + 0.5 * sin(d * 5.0 - uPulse * 9.0));
    s.y += uVel * (0.15 + aSeed.z * aSeed.z * 1.1);
    s.x += uVel * sin(aSeed.y * TAU) * 0.18;
    view = (viewMatrix * vec4(s.xyz * uFit + uOffset, 1.0)).xyz;
    col = mix(vec3(0.62, 0.035, 0.08), vec3(2.6, 0.75, 0.36), s.w);
    alpha = (0.45 + 0.55 * aRand) * uGlow * smoothstep(0.6, 2.0, -view.z);
    size = 0.55;
  }

  void main() {
    float pull = uSuck * 0.8;
    float r = aRadius * (1.0 - pull) + 0.15;
    float omega = 0.08 + 0.9 / (aRadius + 0.6);
    float ang = aAngle + uTime * omega;
    vec3 pos = vec3(cos(ang) * r, aHeight * (1.0 - pull), sin(ang) * r);
    vec4 disc = modelViewMatrix * vec4(pos, 1.0);
    float heat = 1.0 - smoothstep(1.2, 7.0, aRadius);
    vec3 discCol = mix(vec3(0.5, 0.04, 0.07), vec3(3.2, 1.0, 0.45), heat * heat);
    float discAlpha = 0.35 + 0.65 * aRand;

    vec3 view, viewB, colB;
    float size, alphaB, sizeB;
    place(uFrom, disc, discCol, discAlpha, view, vColor, vAlpha, size);
    if (uMix > 0.0) {
      place(uTo, disc, discCol, discAlpha, viewB, colB, alphaB, sizeB);
      float m = smoothstep(aSeed.z * 0.4, aSeed.z * 0.4 + 0.6, uMix);
      view = mix(view, viewB, m);
      vec2 kick = vec2(cos(aSeed.y * TAU), sin(aSeed.y * TAU)) * (0.2 + aSeed.x * 0.9);
      view.xy += kick * sin(m * 3.14159) * 0.55;
      vColor = mix(vColor, colB, m);
      vAlpha = mix(vAlpha, alphaB, m);
      size = mix(size, sizeB, m);
    }
    gl_Position = projectionMatrix * vec4(view, 1.0);
    gl_PointSize = min(uSize * aScale * uPixelRatio * size / max(-view.z, 0.1), 40.0 * uPixelRatio);
  }
`;

export const particlesFragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.05, d);
    gl_FragColor = vec4(vColor * a * vAlpha, 1.0);
  }
`;

/* Project "screens" in the Work flythrough: bend + RGB split driven by scroll velocity */
export const screenVertex = /* glsl */ `
  uniform float uBend;
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    p.z += sin(uv.x * 3.14159) * uBend;
    p.z += sin(uv.y * 3.14159) * uBend * 0.35;
    p.z += sin(uv.x * 5.0 + uTime * 1.2) * 0.015;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

export const screenFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uShift;
  uniform float uOpacity;
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vec2 uv = vUv;
    float r = texture2D(uMap, uv + vec2(uShift, 0.0)).r;
    vec2 gb = texture2D(uMap, uv).gb;
    float b = texture2D(uMap, uv - vec2(uShift, 0.0)).b;
    vec3 c = vec3(r, gb.x, b) * 0.78;
    // faint scanlines + a moving sheen
    c *= 0.94 + 0.06 * sin(uv.y * 900.0);
    float sheen = smoothstep(0.08, 0.0, abs(uv.x + uv.y * 0.4 - fract(uTime * 0.08) * 2.4 + 0.4));
    c += vec3(0.08, 0.02, 0.02) * sheen;
    // glowing red rim
    vec2 d = min(uv, 1.0 - uv);
    float rim = 1.0 - smoothstep(0.0, 0.006, min(d.x, d.y * 1.6));
    c = mix(c, vec3(1.4, 0.05, 0.06), rim);
    gl_FragColor = vec4(c, uOpacity);
  }
`;

/* Katana slash trail: an arc that streaks in behind the blade */
export const slashVertex = /* glsl */ `
  varying vec2 vPos;
  void main() {
    vPos = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const slashFragment = /* glsl */ `
  uniform float uProgress;
  uniform float uOpacity;
  varying vec2 vPos;
  #define PI 3.14159265
  void main() {
    float ang = mod(atan(vPos.y, vPos.x), 2.0 * PI) / (1.15 * PI); // 0..1 along the arc
    float r = (length(vPos) - 2.2) / 1.7;                        // 0 inner .. 1 outer
    float head = 1.0 - uProgress;                                  // the swing runs clockwise
    float d = ang - head;
    float trail = smoothstep(0.0, 0.02, d) * (1.0 - smoothstep(0.0, 0.5, d));
    float core = pow(smoothstep(0.0, 1.0, r), 6.0);
    float soft = smoothstep(0.0, 1.0, r) * 0.35;
    float a = trail * (core * 0.9 + soft * 0.6) * uOpacity;
    vec3 c = mix(vec3(1.0, 0.03, 0.05), vec3(1.5, 0.7, 0.65), core * trail);
    gl_FragColor = vec4(c * a, 1.0);
  }
`;

/* Drifting cinematic mist (fbm noise) */
export const mistFragment = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uColor;
  uniform float uSeed;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
    return v;
  }
  void main() {
    vec2 p = vUv * vec2(3.0, 1.6) + uSeed;
    float n = fbm(p + vec2(uTime * 0.035, uTime * 0.01));
    n = fbm(p + n * 1.4 - vec2(uTime * 0.02, 0.0));
    float m = smoothstep(0.35, 0.85, n);
    float edge = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.55, vUv.y) * smoothstep(0.0, 0.15, vUv.x) * smoothstep(1.0, 0.85, vUv.x);
    gl_FragColor = vec4(uColor * m * edge * uOpacity, 1.0);
  }
`;
