export const strokeVertex = /* glsl */ `
  attribute vec3 aInk; // 0 at the head to 1 at the tail, across -1 to 1, length along the stroke
  varying vec3 vInk;
  varying float vNear;
  void main() {
    vInk = aInk;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNear = smoothstep(-9.0, -4.6, mv.z);
    gl_Position = projectionMatrix * mv;
  }
`;

const PAINT = /* glsl */ `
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
  varying float vNear;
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
    float l = dot(c, vec3(0.3, 0.55, 0.15));
    c = max(mix(vec3(l), c, 1.15), 0.0) * mix(0.55, 1.02, smoothstep(0.08, 0.65, l)); // darker edges, hotter heart
    // round like a tube, lit from one side, and darker as it swings to the back
    float q = clamp(bend / max(body, 0.05), -1.0, 1.0);
    float round_ = sqrt(1.0 - q * q);
    c *= (0.42 + 0.62 * round_ + 0.3 * q * round_) * mix(0.3, 1.1, vNear);
    gl_FragColor = vec4(c * uLevel, cover);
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
    gl_PointSize = uPx * (0.009 + 0.028 * aSeed.z * aSeed.z) / -mv.z * smoothstep(0.0, 0.15, t) * smoothstep(1.0, 0.6, t);
    gl_Position = projectionMatrix * mv;
  }
`;
export const emberFragment = /* glsl */ `
  uniform vec3 uTone[5];
  uniform vec3 uTone2[5];
  uniform float uLevel;
  uniform float uTime;
  varying float vSeed;
  void main() {
    vec2 q = gl_PointCoord - 0.5;
    float a = vSeed * 20.0 + uTime * (vSeed - 0.4) * 2.0;
    q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q;
    float d = abs(q.x) * 1.7 + abs(q.y);
    if (d > 0.48) discard;
    float two = step(0.5, fract(vSeed * 13.0));
    gl_FragColor = vec4(mix(mix(uTone[2], uTone[4], step(d, 0.24)), mix(uTone2[2], uTone2[4], step(d, 0.24)), two) * uLevel, 1.0);
  }
`;

export const cutVertex = /* glsl */ `
  varying vec2 vPos;
  void main() {
    vPos = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** The sword's own cut: a crescent of light that hangs behind the point while the blade swings. */
export const cutFragment = /* glsl */ `
  uniform float uSpread; // how far it reaches back, in radians
  uniform float uOpacity;
  varying vec2 vPos;
  float lane(float n) { return fract(sin(n * 91.7 + 3.1) * 4375.5); }
  void main() {
    float r = length(vPos) / 3.79;
    float back = (1.5708 + 0.07 * r * r - atan(vPos.y, vPos.x)) / uSpread; // 0 at the blade, 1 at the tail
    if (back < 0.0 || back > 1.0) discard;
    float x = (0.995 - r) / (0.5 * pow(1.0 - back, 0.75) + 0.001); // 0 on the outer edge, 1 on the inner one
    float w = fwidth(x) + 0.002;
    // white heat on the edge, thinning towards the tail, then the blues of the sword
    float hot = 0.15 * (1.0 - back * 0.6) + 0.016 * sin(back * 37.0) + 0.01 * sin(back * 91.0 + 2.0);
    vec3 c = mix(vec3(1.3), vec3(0.1, 0.52, 1.0), smoothstep(hot - w, hot + w, x));
    c = mix(c, vec3(0.012, 0.13, 0.85), smoothstep(0.32 - w, 0.32 + w, x + 0.02 * sin(back * 23.0)));
    // the inside breaks up into loose strands, each with a pointed end, like a dry brush
    float s = r * 40.0 + back * 1.4;
    float end = 0.16 + 1.1 * lane(floor(s)) * (1.2 - x) - 1.5 * pow(abs(fract(s) - 0.5) * 2.0, 2.0) * smoothstep(0.42, 0.7, x);
    float b = fwidth(back) + 0.004;
    float strand = smoothstep(-b, b, end - back);
    float a = smoothstep(0.0, w, x) * mix(1.0, strand * smoothstep(1.0, 0.36, x) * 0.9, smoothstep(0.42, 0.44, x));
    gl_FragColor = vec4(c, a * (1.0 - smoothstep(0.7, 1.0, back)) * uOpacity);
  }
`;
