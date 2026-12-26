export const RINGS = 24;
export const STEP = 2.5;

export const castleVertex = /* glsl */ `
  attribute vec4 aFace; // place on the face and the face's size
  attribute float aMat;
  attribute vec4 aAt;   // x, y, z, ring
  attribute vec4 aRot;
  attribute float aSeed;
  uniform float uTravel;
  uniform float uTwist;
  uniform float uTurn[${RINGS}];
  uniform vec3 uTouch;  // direction from the eye, strength in z
  varying vec4 vFace;
  varying vec3 vN;
  varying vec3 vP;
  varying vec4 vI; // material, seed, distance, near the finger
  varying vec4 vClip;
  vec3 spin(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
  void main() {
    float span = ${(RINGS * STEP).toFixed(1)};
    float z = 6.0 - mod(6.0 - (aAt.z + uTravel), span);
    vec3 p = spin(aRot, position * ${STEP.toFixed(1)}) + vec3(aAt.xy, z);
    vec3 n = spin(aRot, normal);
    float a = uTurn[int(aAt.w)] + (z - 6.0) * uTwist;
    mat2 m = mat2(cos(a), sin(a), -sin(a), cos(a));
    p.xy = m * p.xy;
    n.xy = m * n.xy;
    vP = p;
    vN = n;
    vFace = aFace;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vClip = projectionMatrix * mv;
    vec4 c = projectionMatrix * modelViewMatrix * vec4(m * aAt.xy, z, 1.0);
    vec2 d = c.xy / c.w - uTouch.xy;
    vI = vec4(aMat, aSeed, -mv.z, exp(-dot(d, d) * 9.0) * uTouch.z);
    gl_Position = vClip;
  }
`;

const HAZE = /* glsl */ `
  uniform float uLevel;
  uniform vec4 uFocus; // bright spot on the screen: x, y, how quickly it falls off, light outside it
  uniform float uFlash;
  vec3 haze(vec2 s) {
    vec2 d = s - uFocus.xy;
    float r = dot(d, d);
    return mix(vec3(0.035, 0.006, 0.03), vec3(0.62, 0.1, 0.035), exp(-r * 5.0)) + vec3(1.0, 0.42, 0.16) * exp(-r * 26.0) * (0.5 + uFlash);
  }
  float focus(vec2 s) {
    vec2 d = s - uFocus.xy;
    return mix(1.0, exp(-dot(d, d) * uFocus.z), 1.0 - uFocus.w);
  }
`;

/** Flat anime shading: two or three tones for each material and an ink line along every edge. */
export const castleFragment = /* glsl */ `
  ${HAZE}
  uniform float uTime;
  varying vec4 vFace;
  varying vec3 vN;
  varying vec3 vP;
  varying vec4 vI;
  varying vec4 vClip;
  float hash(float n) { return fract(sin(n * 91.17) * 4375.85); }
  float bar(float x, float n, float w, float px) {
    float d = abs(fract(x * n + 0.5) - 0.5) / n;
    return smoothstep(w + px, w, d);
  }
  void main() {
    float mat = floor(vI.x + 0.5);
    float seed = vI.y;
    vec2 f = vFace.xy;
    vec2 size = vFace.zw;
    vec2 px = fwidth(f) + 1e-5;
    float w = max(px.x, px.y);
    float far = smoothstep(0.008, 0.045, w);

    vec3 n = normalize(vN);
    vec3 l = normalize(vec3(-vP.xy * 0.24, 1.0));
    float lit = dot(n, l);
    float tone = lit > 0.45 ? 1.0 : lit > 0.02 ? 0.45 : 0.14;

    vec3 c;
    float ink = 0.0;
    if (mat < 0.5) c = vec3(0.23, 0.062, 0.03) * tone;
    else if (mat < 1.5) {
      // sliding paper doors with light behind them
      float awake = step(0.24, hash(seed * 3.1));
      float open = smoothstep(0.55, 0.9, sin(uTime * (0.25 + 0.3 * hash(seed)) + seed * 40.0) * 0.5 + 0.5);
      open = max(open, vI.w);
      float mid = abs(f.x - size.x * 0.5);
      float gap = open * size.x * 0.23;
      vec3 light = hash(seed * 7.7) < 0.78 ? vec3(1.0, 0.3, 0.05) : vec3(0.95, 0.06, 0.045);
      if (mid < gap) {
        // inside: a gold screen and the far end of the room
        float depth = smoothstep(0.0, 0.5, f.y / size.y);
        c = mix(vec3(1.0, 0.46, 0.1), vec3(1.0, 0.24, 0.045), step(0.5, depth) * 0.6);
        ink = smoothstep(w + 0.008, 0.008, abs(f.y / size.y - 0.3) * size.y) * 0.7;
        ink = max(ink, smoothstep(w + 0.008, 0.008, abs(mid - gap * 0.55)) * step(0.3, f.y / size.y) * 0.6);
      } else {
        float s = f.x < size.x * 0.5 ? f.x + gap : f.x - gap;
        float panel = size.x / 4.0;
        vec2 q = vec2(mod(s, panel), f.y);
        float wood = max(smoothstep(0.018 + w, 0.018, min(q.x, panel - q.x)), step(q.y, size.y * 0.2));
        float grid = max(bar(q.x / panel, 3.0, 0.02, px.x / panel), bar(q.y / size.y, 7.0, 0.009, px.y / size.y));
        float glow = 1.0 - length((f / size - vec2(0.5, 0.42)) * vec2(1.0, 1.25));
        float band = glow > 0.6 ? 1.0 : glow > 0.33 ? 0.72 : 0.45;
        c = mix(vec3(0.085, 0.045, 0.075), light * band * (0.8 + 0.5 * vI.w), awake);
        c = mix(c, vec3(0.075, 0.016, 0.014), max(wood, grid * (1.0 - far)));
        c *= 1.0 - far * 0.35;
      }
    } else if (mat < 2.5) {
      c = mix(vec3(0.028, 0.014, 0.034), vec3(0.17, 0.05, 0.085), tone);
      ink = bar(f.x / size.x, floor(size.x * 15.0), 0.005 / size.x, px.x / size.x) * (1.0 - far) * 0.85;
    } else if (mat < 3.5) {
      vec2 q = f / size - 0.5;
      c = mix(vec3(1.0, 0.24, 0.05), vec3(1.0, 0.7, 0.3), step(length(q * vec2(1.3, 1.0)), 0.36));
      ink = bar(f.y / size.y, 5.0, 0.03, px.y / size.y) * 0.5 * (1.0 - far);
    } else if (mat < 4.5) c = mix(vec3(0.2, 0.008, 0.02), vec3(0.8, 0.055, 0.03), tone);
    else {
      c = vec3(0.34, 0.15, 0.05) * tone;
      ink = bar(f.x / size.x, 3.0, 0.012, px.x) * (1.0 - far);
    }
    vec2 e = min(f, size - f);
    float edge = smoothstep(0.009 + w * 1.2, 0.009, min(e.x, e.y)) * (1.0 - far * 0.7);
    ink = max(ink, edge);
    c = mix(c, vec3(0.012, 0.002, 0.006), ink);

    vec2 s = vClip.xy / vClip.w;
    float fog = 1.0 - exp(-vI.z * vI.z * 0.00085);
    c = mix(c, haze(s), fog);
    gl_FragColor = vec4(c * uLevel * focus(s) * (1.0 + uFlash * 0.35), 1.0);
  }
`;

export const deepVertex = /* glsl */ `
  varying vec4 vClip;
  void main() {
    vClip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position = vClip;
  }
`;
export const deepFragment = /* glsl */ `
  ${HAZE}
  varying vec4 vClip;
  void main() {
    vec2 s = vClip.xy / vClip.w;
    gl_FragColor = vec4(haze(s) * uLevel * focus(s), 1.0);
  }
`;
