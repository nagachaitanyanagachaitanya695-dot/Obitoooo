/** Every gadget part uses this one cheap shader: a small light studio is worked out per pixel, no scene lights. */
export const partVertex = /* glsl */ `
  varying vec3 vN;
  varying vec3 vP;
  varying vec2 vUv;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vN = mat3(modelMatrix) * normal;
    vP = w.xyz;
    vUv = uv;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

export const partFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uGlow;
  uniform float uMetal;
  uniform float uRough;
  uniform float uGlass;
  uniform float uMapGlow;
  uniform float uFlash;
  uniform float uLevel;
  #ifdef USE_PRINT
    uniform sampler2D uMap;
  #endif
  varying vec3 vN;
  varying vec3 vP;
  varying vec2 vUv;

  float strip(float d, float edge) { return smoothstep(edge - uRough * 0.45 - 0.02, edge + uRough * 0.2 + 0.02, d); }

  // what a shiny surface sees: a white softbox above, red and orange strips at the sides
  vec3 studio(vec3 r) {
    vec3 c = vec3(0.012, 0.01, 0.012) + vec3(0.05, 0.03, 0.03) * max(r.y, 0.0);
    c += vec3(1.5, 1.45, 1.5) * strip(dot(r, normalize(vec3(-0.25, 0.9, 0.5))), 0.9);
    c += vec3(1.8, 0.12, 0.17) * strip(dot(r, normalize(vec3(-1.0, 0.05, 0.12))), 0.86);
    c += vec3(1.6, 0.52, 0.1) * strip(dot(r, normalize(vec3(1.0, -0.25, 0.25))), 0.88);
    c += vec3(0.32) * strip(dot(r, normalize(vec3(0.35, 0.1, 1.0))), 0.95);
    return c;
  }

  void main() {
    vec3 n = normalize(vN);
    vec3 v = normalize(cameraPosition - vP);
    if (!gl_FrontFacing) n = -n;
    float facing = clamp(dot(n, v), 0.0, 1.0);
    float f = pow(1.0 - facing, 4.0);
    vec3 base = uColor;
    vec3 glow = uGlow;
    #ifdef USE_PRINT
      vec4 m = texture2D(uMap, vUv);
      base = m.rgb;
      glow += m.rgb * uMapGlow;
    #endif
    float key = max(dot(n, normalize(vec3(-0.35, 0.65, 0.75))), 0.0);
    float rim = max(dot(n, normalize(vec3(0.9, -0.3, -0.2))), 0.0);
    vec3 diffuse = base * (0.1 + key * 0.75 + rim * vec3(0.9, 0.12, 0.08)) * (1.0 - uMetal * 0.75);
    vec3 seen = studio(reflect(-v, n));
    vec3 c = diffuse + seen * mix(vec3(0.05 + 0.6 * f), base * 1.5 + 0.35 * f, uMetal) + glow;
    c += (vec3(1.0, 0.38, 0.12) * (0.12 + 0.9 * f)) * uFlash;
    float a = 1.0;
    if (uGlass > 0.5) {
      a = clamp(0.13 + 0.75 * f + min(dot(seen, vec3(0.1)), 0.3) + uFlash * 0.2, 0.0, 0.95);
      c = base * 0.35 + min(seen, vec3(1.1)) * vec3(0.42, 0.3, 0.3) + vec3(0.75, 0.13, 0.12) * f;
    }
    gl_FragColor = vec4(clamp(c, 0.0, 6.0) * uLevel, a);
  }
`;

/** A sheet of small "+" marks, like a cutting mat, that leans away from the finger and ripples on a tap. */
export const matVertex = /* glsl */ `
  varying vec2 vP;
  void main() {
    vP = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const matFragment = /* glsl */ `
  uniform vec3 uTouch;
  uniform vec3 uTap;
  uniform vec2 uGlowAt;
  uniform float uLevel;
  uniform float uScroll;
  varying vec2 vP;
  void main() {
    vec2 d = vP - uTouch.xy;
    float near = exp(-dot(d, d) * 0.28) * uTouch.z;
    vec2 q = vP + d * near * 0.35;
    vec2 e = vP - uTap.xy;
    float dist = length(e);
    float wave = exp(-pow(abs(dist - uTap.z * 9.0), 2.0) * 1.4) * (1.0 - uTap.z) * step(0.001, uTap.z);
    q -= e / max(dist, 0.1) * wave * 0.4;
    q.y -= uScroll;
    vec2 g = abs(fract(q / 0.62) - 0.5) * 0.62;
    float w = fwidth(vP.x) * 0.9;
    float line = min(g.x, g.y);
    float arm = max(g.x, g.y);
    float plus = (1.0 - smoothstep(w * 0.4, w * 1.4, line)) * (1.0 - smoothstep(0.045, 0.045 + w, arm));
    vec2 h = vP - uGlowAt;
    float halo = exp(-dot(h, h) * 0.06);
    vec3 c = mix(vec3(0.17, 0.02, 0.03), vec3(0.24, 0.06, 0.015), smoothstep(-3.0, 3.0, h.x + h.y)) * halo * 0.38;
    c += plus * (vec3(0.2, 0.07, 0.07) * (0.35 + halo) + vec3(1.0, 0.34, 0.1) * (near * 0.9 + wave * 1.2));
    gl_FragColor = vec4(c * uLevel, 1.0);
  }
`;
