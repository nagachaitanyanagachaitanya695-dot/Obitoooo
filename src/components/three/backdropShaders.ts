const head = /* glsl */ `
  uniform float uTime;
  uniform float uLevel;   // overall brightness
  uniform float uScroll;  // page scroll in screens
  uniform float uSuck;
  uniform float uPulse;   // 0..1 after a tap
  uniform float uAspect;
  uniform vec2 uPointer;
`;

/* ---------------- 1. liquid metal ---------------- */

export const liquidVertex = /* glsl */ `
  varying vec2 vP;
  void main() {
    vP = position.xy;
    gl_Position = vec4(position.xy, 0.999, 1.0);
  }
`;

export const liquidFragment = /* glsl */ `
  ${head}
  varying vec2 vP;

  float surface(vec2 p) {
    float t = uTime * 0.16;
    p += vec2(0.9, 0.35) * uScroll * 0.45;
    for (int i = 1; i < 5; i++) {
      float f = float(i);
      p.x += 0.62 / f * sin(f * p.y * 1.15 + t * 1.5 + f * 1.9);
      p.y += 0.55 / f * cos(f * p.x * 1.05 - t * 1.2 + f * 0.8);
    }
    return sin(p.x * 1.25 + p.y * 0.9) + 0.35 * sin(p.y * 2.1 - p.x * 0.7 + t);
  }

  /* a dark photo studio with a few long lamps: this is what the metal reflects */
  float lamp(float x, float at, float w) {
    float d = x - at;                       // sharp on one side, long falloff on the other
    float soft = exp(-max(d, 0.0) / w) * smoothstep(-0.035, 0.0, d);
    return soft * soft;
  }
  vec3 studio(vec3 r) {
    vec3 c = vec3(0.0015, 0.0006, 0.001);
    c += vec3(1.1, 0.03, 0.055) * lamp(r.y + r.x * 0.35, 0.34, 0.3);
    c += vec3(1.7, 0.5, 0.12) * lamp(r.y - r.x * 0.5, 0.74, 0.09);
    c += vec3(0.55, 0.01, 0.05) * lamp(-r.x + r.y * 0.2, 0.5, 0.26);
    c += vec3(0.75, 0.62, 0.64) * lamp(-r.y - r.x * 0.2, 0.66, 0.05);
    return c;
  }

  void main() {
    vec2 p = vP * vec2(max(uAspect, 0.62), 1.0) * 1.25;
    vec2 m = uPointer * vec2(uAspect, 1.0) * 1.25;
    float d = length(p - m);
    vec2 q = p + normalize(p - m + 1e-4) * 0.16 * exp(-d * d * 1.6);
    float ring = length(p) - (1.0 - uPulse) * 2.6;
    q += normalize(p + 1e-4) * 0.12 * uPulse * exp(-ring * ring * 14.0);

    const float e = 0.012;
    float h = surface(q);
    vec2 g = vec2(surface(q + vec2(e, 0.0)) - h, surface(q + vec2(0.0, e)) - h) / e;
    vec3 n = normalize(vec3(-g * 0.42, 1.0));
    vec3 v = normalize(vec3(p * 0.28, 1.6));
    vec3 r = reflect(-v, n);
    float fres = pow(1.0 - max(dot(n, v), 0.0), 2.5);
    vec3 c = studio(r) * (0.35 + 1.1 * fres);
    c *= smoothstep(-1.3, 0.9, h) * 0.85 + 0.15;                   // folds fall into shadow
    c *= 1.0 - 0.35 * smoothstep(0.6, 1.9, length(vP * vec2(0.9, 1.0)));
    gl_FragColor = vec4(c * uLevel, 1.0);
  }
`;

/* ---------------- 2. silk ---------------- */

export const silkVertex = /* glsl */ `
  ${head}
  uniform float uSeed;
  varying vec2 vUv;
  varying float vFold;
  varying float vDepth;

  vec3 sheet(vec2 q) {
    float t = uTime * 0.22 + uSeed;
    float x = (q.x - 0.5) * 17.0;
    float s = x * 0.42 + uSeed + uScroll * 0.5;
    float width = 1.5 + 0.9 * sin(s * 0.8 - t * 0.7);
    float twist = s * 0.9 + t * 0.8 + sin(s * 0.6 - t) * 0.9;
    float v = (q.y - 0.5) * 2.0 * width;
    vec3 p = vec3(x, 0.0, 0.0);
    p.y = 0.85 * sin(s + t) + 0.4 * sin(s * 2.1 - t * 1.3) + v * cos(twist);
    p.z = 0.8 * cos(s * 0.8 - t * 0.6) + v * sin(twist);
    p.y += 0.22 * sin(q.y * 7.0 + s * 2.0 + t * 1.4);
    p.y += uPulse * 0.5 * sin(x * 2.0 - uTime * 6.0) * exp(-x * x * 0.06);
    p.xy += uPointer * vec2(0.25, 0.35) * exp(-pow(x / 4.0 - uPointer.x, 2.0));
    return p;
  }

  void main() {
    vUv = uv;
    vec3 p = sheet(uv);
    vec3 dx = sheet(uv + vec2(0.004, 0.0)) - p;
    vec3 dy = sheet(uv + vec2(0.0, 0.01)) - p;
    vec3 n = normalize(normalMatrix * cross(dx, dy));
    vFold = abs(n.z);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

export const silkFragment = /* glsl */ `
  ${head}
  uniform float uSeed;
  varying vec2 vUv;
  varying float vFold;
  varying float vDepth;
  void main() {
    float rows = vUv.y * 120.0;
    float w = max(fwidth(rows), 0.001);
    float f = abs(fract(rows) - 0.5);
    float thread = smoothstep(0.5 - min(0.5, w * 1.1), 0.5, f);
    thread = mix(thread, 0.35, smoothstep(0.5, 1.4, w));          // far threads melt into a sheen
    float id = floor(rows + 0.5);
    float rnd = fract(sin(id * 91.7 + uSeed * 13.0) * 4375.5);
    float run = fract(vUv.x * 0.9 - uTime * (0.03 + 0.05 * rnd) + rnd * 7.0);
    float spark = pow(run, 26.0) * step(0.55, rnd);                // light running along some threads
    float edge = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
    float rim = pow(1.0 - vFold, 2.2);                             // brighter where the sheet turns away
    float k = 0.5 + 0.5 * sin(vUv.x * 7.0 + vUv.y * 2.0 + uSeed + uTime * 0.15);
    vec3 col = mix(vec3(0.62, 0.02, 0.06), vec3(1.25, 0.36, 0.08), k * k);
    col = mix(col, vec3(1.0, 0.16, 0.24), 0.35 * vUv.y);
    float a = thread * (0.14 + 0.95 * rim) + rim * 0.05 + 0.004;
    float fade = smoothstep(16.0, 7.0, vDepth);
    gl_FragColor = vec4((col * a + vec3(1.5, 0.75, 0.4) * spark * thread * 0.9) * edge * fade * uLevel, 1.0);
  }
`;

/* ---------------- 3. hexagon wall ---------------- */

export const hexVertex = /* glsl */ `
  ${head}
  varying vec3 vLocal;
  varying vec3 vN;
  varying vec3 vView;
  varying float vLift;
  varying float vHeat;
  void main() {
    vec2 c = vec2(instanceMatrix[3][0], instanceMatrix[3][1]);
    float t = uTime * 0.55;
    vec2 w = c + vec2(0.0, -uScroll * 2.2);
    float lift = sin(w.x * 0.55 + t) * 0.5 + sin(w.y * 0.7 - t * 0.8 + w.x * 0.25) * 0.5;
    float rnd = fract(sin(dot(floor(c * 7.0), vec2(12.9, 78.2))) * 43758.5);
    lift += (rnd - 0.5) * 0.45;
    vec2 m = uPointer * vec2(uAspect, 1.0) * 4.6;
    float near = exp(-dot(c - m, c - m) * 0.28);
    float ring = length(c) - (1.0 - uPulse) * 9.0;
    float wave = uPulse * exp(-ring * ring * 0.9);
    lift += near * 0.8 + wave * 1.6;
    vLift = lift;
    vHeat = clamp(0.5 + 0.5 * sin(w.x * 0.32 - w.y * 0.45 + t * 0.6), 0.0, 1.0);
    vHeat = pow(vHeat, 3.5) + near * 0.5 + wave;
    vLocal = position;
    vec3 p = position;
    p.z += lift * 0.85;
    vec4 mv = modelViewMatrix * instanceMatrix * vec4(p, 1.0);
    vN = normalize(normalMatrix * normal);
    vView = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

export const hexFragment = /* glsl */ `
  ${head}
  varying vec3 vLocal;
  varying vec3 vN;
  varying vec3 vView;
  varying float vLift;
  varying float vHeat;
  void main() {
    vec3 v = normalize(vView);
    vec3 n = normalize(vN);
    float cap = step(1.499, vLocal.z);
    vec3 hot = mix(vec3(0.8, 0.012, 0.05), vec3(1.5, 0.2, 0.07), smoothstep(0.55, 1.25, vHeat));

    // cap: polished black glass with a lit bevel
    vec2 q = abs(vLocal.xy);
    float hex = max(q.x, q.x * 0.5 + q.y * 0.8660254) / (0.3 * 0.94 * 0.8660254); // 1 at the rim
    float bevel = smoothstep(0.93, 0.99, hex);
    vec3 l = normalize(vec3(-0.5, 0.8, 0.55));
    float gloss = pow(max(dot(reflect(-v, n), l), 0.0), 5.0);
    vec3 top = vec3(0.0018, 0.001, 0.0015) + vec3(0.05, 0.012, 0.018) * gloss * (0.6 + 0.4 * vLift);
    top += hot * bevel * (0.012 + 0.42 * vHeat);

    // sides: light leaking up from behind the wall
    float deep = clamp((1.5 - vLocal.z) / 1.6, 0.0, 1.0);
    vec3 side = hot * (0.02 + 1.5 * deep * deep) * (0.04 + 1.1 * vHeat);

    vec3 c = mix(side, top, cap);
    c *= smoothstep(20.0, 11.0, length(vView));
    gl_FragColor = vec4(c * uLevel, 1.0);
  }
`;
