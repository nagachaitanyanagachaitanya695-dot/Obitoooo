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
    vec3 irisCol = mix(vec3(2.9, 0.1, 0.06), vec3(0.4, 0.0, 0.012), smoothstep(0.05, 1.0, r));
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
    col += vec3(0.9, 0.02, 0.03) * halo * 0.3 * uGlow * uReveal;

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
    gl_FragColor = vec4(vec3(1.1, 0.03, 0.05) * a * uOpacity, 1.0);
  }
`;

/* Logarithmic-spiral vortex backdrop */
export const vortexFragment = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  varying vec2 vUv;
  void main() {
    vec2 uv = (vUv - 0.5) * 10.0;
    float r = length(uv);
    float a = atan(uv.y, uv.x);
    float lr = log(r + 0.0001);
    float s1 = sin(a * 3.0 + lr * 7.0 - uTime * 2.2);
    float s2 = sin(a * 5.0 + lr * 11.0 - uTime * 3.4 + 1.3);
    float bands = pow(smoothstep(0.2, 1.0, s1), 2.0) + 0.5 * pow(smoothstep(0.5, 1.0, s2), 3.0);
    float hole = smoothstep(0.08, 0.6, r);
    float fade = 1.0 - smoothstep(1.2, 4.6, r);
    vec3 c = mix(vec3(0.06, 0.0, 0.003), vec3(0.9, 0.06, 0.02), smoothstep(0.6, 1.4, bands));
    gl_FragColor = vec4(c * bands * hole * fade * uIntensity, 1.0);
  }
`;

/* Particle accretion disc */
export const particlesVertex = /* glsl */ `
  uniform float uTime;
  uniform float uSuck;
  uniform float uPixelRatio;
  uniform float uSize;
  attribute float aRadius;
  attribute float aAngle;
  attribute float aHeight;
  attribute float aScale;
  attribute float aRand;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float pull = uSuck * 0.8;
    float r = aRadius * (1.0 - pull) + 0.15;
    float omega = 0.08 + 0.9 / (aRadius + 0.6);
    float ang = aAngle + uTime * omega;
    vec3 pos = vec3(cos(ang) * r, aHeight * (1.0 - pull), sin(ang) * r);
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * aScale * uPixelRatio / -mv.z;
    float heat = 1.0 - smoothstep(1.2, 7.0, aRadius);
    vColor = mix(vec3(0.14, 0.004, 0.012), vec3(1.6, 0.35, 0.12), heat * heat);
    vColor = mix(vColor, vec3(1.4), step(0.985, aRand) * 0.8);
    vAlpha = 0.35 + 0.65 * aRand;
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
