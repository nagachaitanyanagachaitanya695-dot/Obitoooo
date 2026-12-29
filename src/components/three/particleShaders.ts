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
      alpha = discAlpha * (1.0 - aExtra);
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
