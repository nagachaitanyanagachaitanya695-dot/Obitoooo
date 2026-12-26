export const letterVertex = /* glsl */ `
  attribute float aHalf;
  uniform vec4 uCut; // cut line in the letter: direction across it, distance; how far apart
  varying vec3 vL;
  varying vec3 vN;
  varying float vHalf;
  varying vec4 vClip;
  void main() {
    vL = position;
    vHalf = aHalf;
    vec3 p = position;
    float open = uCut.w * aHalf;
    // the halves slide along the cut, drift apart and tip over
    vec2 along = vec2(-uCut.y, uCut.x);
    float a = open * 0.55;
    p.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xy;
    p.xy += uCut.xy * open * 0.42 + along * open * 0.3;
    p.z += open * 0.25;
    vN = normalize(mat3(modelMatrix) * normal);
    vClip = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    gl_Position = vClip;
  }
`;

export const letterFragment = /* glsl */ `
  uniform vec4 uCut;
  uniform vec3 uFace;
  uniform vec3 uSide;
  uniform float uOutline;
  uniform float uHeat;
  uniform float uLevel;
  uniform float uPx; // size of a halftone dot on the screen
  varying vec3 vL;
  varying vec3 vN;
  varying float vHalf;
  varying vec4 vClip;
  void main() {
    float d = dot(vL.xy, uCut.xy) - uCut.z;
    if (d * vHalf < 0.0) discard;
    float open = smoothstep(0.02, 0.12, uCut.w);
    if (uOutline > 0.5) {
      gl_FragColor = vec4(vec3(0.004, 0.0, 0.002) * uLevel, 1.0);
      return;
    }
    vec3 n = normalize(vN);
    float front = step(0.5, abs(n.z));
    vec2 g = gl_FragCoord.xy / uPx;
    g = mat2(0.707, 0.707, -0.707, 0.707) * g;
    float dotR = length(fract(g) - 0.5);
    // manga shading: dots that grow towards the bottom
    float shade = smoothstep(0.45, -0.75, vL.y);
    float dots = smoothstep(0.06, -0.06, dotR - shade * 0.52);
    vec3 face = mix(uFace, uSide, dots * 0.85);
    vec3 side = mix(uSide * 0.16, uSide * 0.55, step(0.1, dot(n, normalize(vec3(-0.5, 0.8, 0.2)))));
    vec3 c = gl_FrontFacing ? mix(side, face, front) : uSide * 0.1;
    // the fresh cut glows
    float edge = smoothstep(0.075, 0.045, abs(d)) * open;
    c = mix(c, mix(vec3(1.0, 0.2, 0.03), vec3(1.0, 0.85, 0.6), step(abs(d), 0.03)), edge * (0.3 + 0.7 * uHeat));
    gl_FragColor = vec4(c * uLevel, 1.0);
  }
`;

export const pageVertex = /* glsl */ `
  varying vec2 vP;
  void main() {
    vP = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** A manga page: printed dots, and speed lines racing to where the action is. */
export const pageFragment = /* glsl */ `
  uniform sampler2D uNoise;
  uniform vec3 uAim;    // where the lines point, size of the calm middle
  uniform vec4 uHit;    // last hit: place, age, strength
  uniform float uTime;
  uniform float uLevel;
  uniform float uRush;
  uniform float uScroll;
  varying vec2 vP;
  const float TAU = 6.2831853;
  void main() {
    vec2 d = vP - uAim.xy;
    float r = length(d) / uAim.z;
    float a = atan(d.y, d.x) / TAU + 0.5;

    // sky: flat red steps, joined by printed dots
    float glow = 1.18 - r * 0.62;
    vec2 g = mat2(0.707, 0.707, -0.707, 0.707) * (vP + vec2(0.0, uScroll)) * 2.6;
    float dotR = length(fract(g) - 0.5);
    float steps = glow * 3.0;
    float part = fract(steps);
    float lvl = floor(steps) + smoothstep(0.05, -0.05, dotR - part * 0.72);
    vec3 c = vec3(0.012, 0.001, 0.005);
    c = mix(c, vec3(0.13, 0.004, 0.014), clamp(lvl, 0.0, 1.0));
    c = mix(c, vec3(0.5, 0.012, 0.02), clamp(lvl - 1.0, 0.0, 1.0));
    c = mix(c, vec3(0.92, 0.07, 0.025), clamp(lvl - 2.0, 0.0, 1.0));

    // ink lines, redrawn a few times a second like animation frames
    float frame = floor(uTime * 8.0);
    float jit = fract(sin(frame * 12.9) * 437.5);
    float n = texture2D(uNoise, vec2(a * 3.0, 0.13 + jit)).r * 0.55 + texture2D(uNoise, vec2(a * 8.0, 0.61 + jit * 0.7)).g * 0.5;
    float reach = 1.75 - (n - 0.45) * 3.2 - uRush * 0.45;
    float ink = smoothstep(0.02, 0.1, r - reach) * smoothstep(0.42, 0.46, n);
    c = mix(c, vec3(0.006, 0.0, 0.003), ink);

    // a hit: spiky star, white then orange then ink
    vec2 e = vP - uHit.xy;
    float er = length(e);
    float ea = atan(e.y, e.x) / TAU;
    float spike = abs(fract(ea * 13.0 + 0.2) - 0.5) * 2.0;
    float tall = 0.62 + 0.75 * spike * (0.6 + 0.7 * fract(sin(floor(ea * 13.0 + 0.2) * 91.7) * 437.0));
    float size = (1.0 - exp(-uHit.z * 13.0)) * 2.1 * tall;
    float hollow = smoothstep(0.1, 0.42, uHit.z) * 3.3;
    float star = step(er, size) * step(hollow * tall * 0.75, er) * step(0.01, uHit.w);
    vec3 paint = er > size * 0.86 ? vec3(0.006, 0.0, 0.003) : er > size * 0.6 ? vec3(0.9, 0.17, 0.02) : vec3(0.62, 0.5, 0.4);
    c = mix(c, paint, star);
    gl_FragColor = vec4(c * uLevel, 1.0);
  }
`;

export const trailVertex = /* glsl */ `
  attribute vec2 aInk;
  varying vec2 vInk;
  void main() {
    vInk = aInk;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
export const trailFragment = /* glsl */ `
  uniform float uLevel;
  varying vec2 vInk;
  void main() {
    float w = (1.0 - vInk.x) * smoothstep(0.0, 0.12, vInk.x) - abs(vInk.y);
    if (w < 0.0) discard;
    gl_FragColor = vec4((w > 0.3 ? vec3(1.0, 0.95, 0.88) : vec3(1.0, 0.16, 0.05)) * uLevel, 1.0);
  }
`;
