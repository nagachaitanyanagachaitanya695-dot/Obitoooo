export const strokeVertex = /* glsl */ `
  attribute vec3 aInk; // 0 at the head to 1 at the tail, across -1 to 1, length along the stroke
  varying vec3 vInk;
  void main() {
    vInk = aInk;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const PAINT = /* glsl */ `
  uniform sampler2D uNoise;
  uniform vec3 uTone[5]; // dark to light
  uniform vec3 uKind;    // foam, jagged, swirl
  uniform float uTime;
  uniform float uLevel;
  // flat bands of colour with clean edges, like cel paint. f: how deep inside the shape
  vec3 paint(float f, float n, float line) {
    float w = fwidth(f) * 0.9 + 0.002;
    vec3 c = uTone[0];
    c = mix(c, uTone[1], smoothstep(0.07 - w, 0.07 + w, f));
    c = mix(c, uTone[2], smoothstep(0.24 - w, 0.24 + w, f + (n - 0.5) * 0.3));
    c = mix(c, uTone[3], smoothstep(0.52 - w, 0.52 + w, f + (n - 0.5) * 0.45));
    c = mix(c, uTone[4], smoothstep(0.84 - w, 0.84 + w, f + (n - 0.5) * 0.5));
    // water is painted the other way round: white crests on the edge, deep blue inside
    vec3 d = uTone[4];
    d = mix(d, uTone[1], smoothstep(0.1 - w, 0.1 + w, f + (n - 0.5) * 0.22));
    d = mix(d, uTone[2], smoothstep(0.42 - w, 0.42 + w, f));
    d = mix(d, uTone[3], line * smoothstep(0.1, 0.16, f) * 0.95);
    return mix(c, d, uKind.x);
  }
`;

export const strokeFragment = /* glsl */ `
  ${PAINT}
  uniform float uFade;
  uniform float uGrow;
  varying vec3 vInk;
  void main() {
    float u = vInk.x;
    float v = vInk.y;
    float s = vInk.z;
    float a = abs(v);
    // tongues sweep backwards from the head along both edges
    float lean = s + a * 0.55 - uTime * 0.9;
    float n1 = texture2D(uNoise, vec2(lean * 0.34, v * 0.17 + 0.3)).r;
    float n2 = texture2D(uNoise, vec2(lean * 0.8 - uTime * 0.25, v * 0.32 + 0.7)).g;
    float saw = abs(fract(s * 1.15 - uTime * 1.6) - 0.5) * 2.0;
    float tongue = mix(smoothstep(0.24, 0.78, n1 * 0.65 + n2 * 0.4), saw, uKind.y * 0.75);
    float head = smoothstep(0.0, 0.1, u);
    float tail = pow(max(1.0 - u, 0.0), 0.65);
    float body = head * tail * (0.3 + 0.85 * tongue) * uGrow;
    float bend = v + (n2 - 0.5) * 0.55 * u + (saw - 0.5) * 0.5 * uKind.y;
    // the tail breaks up into loose tongues
    float torn = smoothstep(0.35, 1.0, u) * smoothstep(0.62, 0.36, n1) * 0.65;
    float f = body - abs(bend) - torn - uFade * (0.4 + n1);
    float px = fwidth(f);
    float cover = smoothstep(-px, px, f);
    if (cover < 0.02) discard;
    float lines = abs(fract((bend * 1.7 + n1 * 1.5) * 1.6) - 0.5);
    float thin = 0.05 + 0.13 * n1;
    float line = smoothstep(thin + 0.03, thin, lines);
    vec3 c = paint(f, n2, line);
    // a few brush lines inside the fire
    c = mix(c, uTone[1], (1.0 - uKind.x) * smoothstep(0.06, 0.03, lines) * step(0.16, f) * step(f, 0.5) * 0.8);
    gl_FragColor = vec4(c * uLevel, cover);
  }
`;

export const wallVertex = /* glsl */ `
  varying vec2 vP;
  void main() {
    vP = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** Behind everything: a brushed circle, rising paint along the bottom, and speed lines on a hit. */
export const wallFragment = /* glsl */ `
  ${PAINT}
  uniform vec3 uRing; // centre and radius of the brushed circle
  uniform vec4 uHit;  // where, how long ago, strength
  uniform float uFloor; // how high the painted flames reach
  uniform float uBottom;
  uniform float uScroll;
  varying vec2 vP;
  const float TAU = 6.2831853;
  void main() {
    vec2 d = vP - uRing.xy;
    float r = length(d);
    float a = atan(d.y, d.x) / TAU;
    vec3 c = uTone[0] * 0.18 + uTone[1] * exp(-r * r / (uRing.z * uRing.z) * 0.9) * 0.13;

    // one sweep of a dry brush, thinning out where it ends
    float along = fract(a - 0.13 - uTime * 0.012);
    float hair = texture2D(uNoise, vec2(along * 0.35, r * 0.55)).r;
    float wide = uRing.z * (0.17 - 0.1 * along);
    float off = abs(r - uRing.z * (1.0 + 0.05 * sin(a * TAU + 1.0))) / wide;
    float dry = smoothstep(0.32, 0.44, hair + (1.0 - along) * 0.22);
    float brush = smoothstep(1.0, 0.86, off + (hair - 0.5) * 0.9) * dry * smoothstep(0.0, 0.015, along) * smoothstep(1.0, 0.9, along);
    c = mix(c, mix(uTone[1], uTone[2], step(0.52, hair)) * 0.5, brush);

    // flames along the bottom
    vec2 q = vP * 0.075;
    float n = texture2D(uNoise, vec2(q.x * 0.9, q.y * 0.55 - uTime * 0.05 - uScroll)).r;
    float n2 = texture2D(uNoise, vec2(q.x * 2.1 + 0.4, q.y * 1.1 - uTime * 0.1 - uScroll * 1.6)).g;
    float y = (vP.y - uBottom) / uFloor;
    float f = (n * 0.8 + n2 * 0.45) * 1.35 - 0.3 - y;
    float cover = smoothstep(0.0, fwidth(f) + 0.002, f);
    c = mix(c, paint(f * 0.62, n2, 0.0) * 0.5, cover);

    // speed lines
    vec2 e = vP - uHit.xy;
    float er = length(e);
    float ea = atan(e.y, e.x) / TAU + 0.5;
    float ray = texture2D(uNoise, vec2(ea * 3.0, uHit.x * 0.13)).r * 0.6 + texture2D(uNoise, vec2(ea * 7.0, 0.7)).g * 0.4;
    float front = uHit.z * 26.0;
    float lines = smoothstep(0.64, 0.655, ray) * smoothstep(1.0 + front * 0.5, 2.0 + front, er) * uHit.w;
    c = mix(c, uTone[2], lines * 0.3);
    gl_FragColor = vec4(c * uLevel, 1.0);
  }
`;

export const emberVertex = /* glsl */ `
  attribute vec4 aSeed;
  uniform float uTime;
  uniform float uScroll;
  uniform vec2 uHalf;
  uniform float uPx;
  varying float vSeed;
  void main() {
    float t = fract(aSeed.y + uTime * (0.03 + 0.05 * aSeed.z) + uScroll * (0.4 + aSeed.z));
    float z = -3.5 + aSeed.w * 5.5;
    vec3 p = vec3((aSeed.x * 2.0 - 1.0) * uHalf.x, (t * 2.4 - 1.2) * uHalf.y, z);
    p.x += sin(uTime * (0.5 + aSeed.z) + aSeed.x * 40.0) * 0.35;
    vSeed = aSeed.z;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = uPx * (0.02 + 0.06 * aSeed.z * aSeed.z) / -mv.z * smoothstep(0.0, 0.15, t) * smoothstep(1.0, 0.6, t);
    gl_Position = projectionMatrix * mv;
  }
`;
export const emberFragment = /* glsl */ `
  uniform vec3 uTone[5];
  uniform float uLevel;
  uniform float uTime;
  varying float vSeed;
  void main() {
    vec2 q = gl_PointCoord - 0.5;
    float a = vSeed * 20.0 + uTime * (vSeed - 0.4) * 2.0;
    q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q;
    float d = abs(q.x) * 1.7 + abs(q.y);
    if (d > 0.48) discard;
    gl_FragColor = vec4(mix(uTone[2], uTone[4], step(d, 0.24)) * uLevel, 1.0);
  }
`;
