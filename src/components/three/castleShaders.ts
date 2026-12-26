export const RINGS = 24;
export const STEP = 2.5;

export const castleVertex = /* glsl */ `
  attribute vec4 aFace; // place on the face and the face's size
  attribute float aMat;
  attribute vec3 aIn;   // place inside its own box
  attribute vec3 aHalf; // half the size of that box
  attribute vec4 aAt;   // x, y, z, ring
  attribute vec4 aRot;
  attribute vec2 aSeed; // seed, size
  attribute vec4 aMove; // out from the wall, along it, own turn, doors open
  uniform float uTravel;
  uniform float uTwist;
  uniform vec2 uBend;   // the shaft curves away in the distance
  uniform float uTurn[${RINGS}];
  uniform vec3 uTouch;
  uniform vec3 uEye;
  varying vec4 vFace;
  varying vec3 vN;
  varying vec3 vP;
  varying vec4 vI; // material, seed, distance, how far its doors are open
  varying vec3 vL;
  varying vec3 vLN;
  varying vec3 vIn;
  varying vec3 vHalf;
  varying vec3 vRay;
  vec3 spin(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
  vec3 yaw(float a, vec3 v) { float c = cos(a); float s = sin(a); return vec3(c * v.x + s * v.z, v.y, c * v.z - s * v.x); }
  void main() {
    float d = mod(6.0 - (aAt.z + uTravel), ${(RINGS * STEP).toFixed(1)});
    float seed = aSeed.x;

    float own = aMove.z;

    float a = uTurn[int(aAt.w)] - d * uTwist;
    mat2 m = mat2(cos(a), sin(a), -sin(a), cos(a));
    vec2 way = normalize(aAt.xy);
    vec3 mid = vec3(aAt.xy + way * aMove.x, 6.0 - d + aMove.y);
    vec3 p = spin(aRot, yaw(own, position) * aSeed.y * ${STEP.toFixed(1)}) + mid;
    vec3 n = spin(aRot, yaw(own, normal));
    vec4 back = vec4(-aRot.xyz, aRot.w);
    p.xy = m * p.xy;
    n.xy = m * n.xy;
    p.xy += uBend * d * d;

    vec3 ray = p - uEye;
    ray.xy = ray.xy * m;
    vRay = yaw(-own, spin(back, ray));
    vP = p;
    vN = n;
    vL = position;
    vLN = normal;
    vIn = aIn;
    vHalf = aHalf;
    vFace = aFace;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vec4 c = projectionMatrix * modelViewMatrix * vec4(m * mid.xy + uBend * d * d, mid.z, 1.0);
    vec2 e = c.xy / c.w - uTouch.xy;
    float doors = max(aMove.w, exp(-dot(e, e) * 9.0) * uTouch.z);
    vI = vec4(aMat, seed, -mv.z, doors);
    gl_Position = projectionMatrix * mv;
  }
`;

const HAZE = /* glsl */ `
  uniform float uLevel;
  uniform vec4 uFocus; // bright spot on the screen: x, y, how quickly it falls off, light outside it
  uniform float uFlash;
  uniform vec2 uRes;
  uniform float uTime;
  uniform vec3 uFireTone;
  uniform sampler2D uNoise;
  // warm light rising from the bottom of the castle, with slow mist in it
  vec3 haze(vec2 s) {
    vec2 d = (s - uFocus.xy) * vec2(uRes.x / uRes.y, 1.0);
    float r = length(d);
    float a = atan(d.y, d.x) / 6.2831853;
    float shaft = texture2D(uNoise, vec2(a * 2.0, uTime * 0.012)).r * texture2D(uNoise, vec2(a * 5.0 + 0.3, 0.4 - uTime * 0.017)).g;
    float mist = texture2D(uNoise, d * 0.22 + vec2(uTime * 0.01, -uTime * 0.016)).r;
    vec3 warm = mix(vec3(1.0, 0.25, 0.035), uFireTone, 0.25);
    vec3 c = mix(vec3(0.012, 0.012, 0.018), warm * 0.42, exp(-r * 2.1) * (0.65 + 0.7 * mist));
    c += warm * exp(-r * 1.5) * shaft * 0.55;
    return c + vec3(1.0, 0.42, 0.1) * exp(-r * r * 34.0) * (0.75 + uFlash);
  }
  // the same light without the mist, for buildings fading into it
  vec3 plainHaze(vec2 s) {
    float r = length((s - uFocus.xy) * vec2(uRes.x / uRes.y, 1.0));
    vec3 warm = mix(vec3(1.0, 0.25, 0.035), uFireTone, 0.25);
    return mix(vec3(0.012, 0.012, 0.018), warm * 0.42, exp(-r * 2.1)) + warm * exp(-r * 1.5) * 0.13 + vec3(1.0, 0.42, 0.1) * exp(-r * r * 34.0) * (0.75 + uFlash);
  }
  // stronger contrast: shadows sink towards black, lit parts get brighter and more colourful
  vec3 grade(vec3 c) {
    float l = dot(c, vec3(0.3, 0.55, 0.15));
    float warm = smoothstep(-0.005, 0.04, c.r - c.b);
    c = max(mix(vec3(l), c, 1.2), 0.0) * mix(vec3(0.75, 1.0, 2.1), vec3(1.12, 0.74, 0.8), warm); // hot orange against deep blue
    return c * mix(0.3, 1.75, smoothstep(0.015, 0.3, l));
  }
  float focus(vec2 s) {
    vec2 d = s - uFocus.xy;
    return mix(1.0, exp(-dot(d, d) * uFocus.z), 1.0 - uFocus.w);
  }
`;

export const castleFragment = /* glsl */ `
  ${HAZE}
  uniform vec3 uLamp[3]; // lanterns of this building
  uniform float uFog;
  uniform vec4 uFire;    // the fire in front: where, how strong
  varying vec4 vFace;
  varying vec3 vN;
  varying vec3 vP;
  varying vec4 vI;
  varying vec3 vL;
  varying vec3 vLN;
  varying vec3 vIn;
  varying vec3 vHalf;
  varying vec3 vRay;
  const vec3 LAMP = vec3(1.0, 0.33, 0.062);
  float hash(float n) { return fract(sin(n * 91.17) * 4375.85); }
  float bar(float x, float n, float w, float px) {
    return smoothstep(w + px, w, abs(fract(x * n + 0.5) - 0.5) / n);
  }

  // looking through open doors: a real room with a floor of mats, gold screens and a lamp
  vec3 inside(vec3 ray, float seed) {
    vec3 h = vHalf * 0.985;
    vec3 t3 = (sign(ray) * h - vIn) / ray;
    float t = min(t3.x, min(t3.y, t3.z));
    vec3 q = (vIn + ray * t) / h;
    vec3 c;
    if (t == t3.y) {
      if (q.y < 0.0) {
        vec2 g = vec2(q.x * 1.5, q.z * 1.0);
        float seam = max(bar(g.x, 1.0, 0.012, 0.01), bar(g.y + step(0.5, fract(g.x * 0.5)) * 0.5, 1.0, 0.012, 0.01));
        c = vec3(0.44, 0.29, 0.1) * (0.85 + 0.25 * texture2D(uNoise, q.xz * vec2(0.3, 3.0)).r) * (1.0 - seam * 0.8);
      } else c = vec3(0.16, 0.07, 0.03) * (1.0 - 0.7 * max(bar(q.x, 2.0, 0.03, 0.01), bar(q.z, 2.0, 0.03, 0.01)));
    } else {
      float u = t == t3.x ? q.z : q.x;
      float n = texture2D(uNoise, vec2(u * 0.3 + seed * 5.0, q.y * 0.34 + seed)).r;
      float hill = smoothstep(0.02, 0.05, n * 1.5 - 0.62 - q.y * 0.55);
      c = mix(vec3(0.98, 0.42, 0.07), vec3(0.25, 0.075, 0.03), hill * 0.85);
      c *= 1.0 - 0.85 * max(bar(u, 1.5, 0.014, 0.008), step(0.86, abs(q.y)));
    }
    float lamp = 1.0 / (0.55 + dot(q - vec3(0.0, 0.25, 0.0), q - vec3(0.0, 0.25, 0.0)) * 0.85);
    // the paper lamp itself, seen from any side
    vec3 o = vIn - vec3(0.0, h.y * 0.25, 0.0);
    float s = clamp(-dot(o, ray) / dot(ray, ray), 0.0, t);
    float near = length(o + ray * s);
    return c * lamp * 0.85 + LAMP * (smoothstep(0.052, 0.045, near) * 1.6 + 0.012 / (near * near + 0.02));
  }

  void main() {
    vec2 s = gl_FragCoord.xy / uRes * 2.0 - 1.0;
    float dim = uLevel * focus(s);
    float fog = 1.0 - exp(-vI.z * vI.z * uFog);
    vec3 away = plainHaze(s);
    if (fog > 0.9) {
      gl_FragColor = vec4(grade(away) * dim, 1.0);
      return;
    }
    float mat = floor(vI.x + 0.5);
    float seed = floor(vI.y * 4096.0 + 0.5) / 4096.0; // exact again after interpolation
    vec2 f = vFace.xy;
    vec2 size = vFace.zw;
    vec2 px = fwidth(f) + 1e-5;
    float w = max(px.x, px.y);
    float far = smoothstep(0.006, 0.035, w);
    float awake = step(0.2, hash(seed * 3.1));
    float flick = 0.93 + 0.07 * sin(uTime * (2.0 + seed * 3.0) + seed * 50.0);

    // light: cool air, warm lanterns close by, the glow from below, and the fire
    vec3 n = normalize(vN);
    bool shines = mat > 0.5 && mat < 1.5 || mat > 2.5 && mat < 3.5; // paper and lanterns bring their own light
    float grain = 0.5;
    vec3 light = vec3(0.085, 0.092, 0.115) * (0.75 + 0.25 * n.z);
    if (!shines) {
      vec2 g = f * (size.x > size.y ? vec2(1.0, 7.0) : vec2(7.0, 1.0));
      grain = texture2D(uNoise, g * 0.55 + seed).r;
      vec3 ln = normalize(vLN);
      for (int i = 0; i < 3; i++) {
      vec3 d = uLamp[i] - vL;
      float r2 = dot(d, d);
      light += LAMP * (0.25 + 0.75 * max(dot(ln, d * inversesqrt(r2)), 0.0)) / (0.05 + r2 * 5.5) * 0.24 * awake * flick;
      }
    }
    light += vec3(1.0, 0.4, 0.13) * pow(clamp(0.5 - 0.5 * n.z, 0.0, 1.0), 1.5) * 1.1;
    vec3 fd = uFire.xyz - vP;
    float fr = dot(fd, fd);
    light += uFireTone * (0.2 + 0.8 * max(dot(n, fd * inversesqrt(fr)), 0.0)) * uFire.w * 16.0 / (14.0 + fr);

    vec2 e = min(f, size - f);
    float rim = min(e.x, e.y);
    float corner = 0.62 + 0.38 * smoothstep(0.0, 0.07, rim); // corners sit in soft shadow
    float ink = smoothstep(0.005 + w, 0.005, rim) * (1.0 - far * 0.85) * 0.75;

    vec3 c;
    if (mat < 0.5) c = mix(vec3(0.17, 0.066, 0.026), vec3(0.33, 0.145, 0.06), smoothstep(0.3, 0.7, grain)) * light * corner;
    else if (mat < 1.5) {
      vec3 ray = normalize(vRay);
      float open = vI.w * size.x * 0.235;
      float mid = abs(f.x - size.x * 0.5);
      if (mid < open) {
        c = inside(ray, seed) * (0.35 + 0.65 * awake) * flick;
        c *= 0.55 + 0.45 * smoothstep(0.0, 0.03, open - mid);
        ink = 0.0;
      } else {
        float s = f.x < size.x * 0.5 ? f.x + open : f.x - open;
        float panel = size.x / 4.0;
        vec2 q = vec2(mod(s, panel), f.y);
        float frame = max(smoothstep(0.016 + w, 0.016, min(q.x, panel - q.x)), smoothstep(size.y * 0.2 + w, size.y * 0.2, q.y));
        frame = max(frame, smoothstep(size.y * 0.955 - w, size.y * 0.955, q.y));
        float grid = max(bar(q.x / panel, 3.0, 0.017, px.x / panel), bar(q.y / size.y, 8.0, 0.0065, px.y / size.y));
        // lamplight through paper: brightest where the lamp stands behind it
        float back = -dot(vIn, ray);
        float near = length(vIn + ray * back);
        float fibre = texture2D(uNoise, f * vec2(2.3, 2.9) + seed).g;
        vec3 paper = LAMP * vec3(1.0, 0.93, 0.85) * (0.34 + 0.95 * exp(-near * near * 13.0)) * (0.82 + 0.36 * fibre) * flick;
        paper = mix(vec3(0.3, 0.3, 0.33) * light, paper + vec3(0.25, 0.21, 0.17) * light * 0.5, awake);
        vec3 bars = vec3(0.1, 0.036, 0.016) * (light + 0.12);
        c = mix(paper, bars, max(frame, grid * (1.0 - far)));
        c *= (1.0 - far * 0.28) * (0.75 + 0.25 * smoothstep(0.0, 0.1, size.y - f.y));
      }
    } else if (mat < 2.5) {
      // rounded clay tiles in rows
      float cols = floor(size.x * 17.0);
      float u = fract(f.x / size.x * cols) - 0.5;
      float row = fract(f.y / size.y * 5.0);
      float round_ = sqrt(max(1.0 - u * u * 3.4, 0.0));
      float tile = mix(mix(0.35, 1.0, round_) * (0.6 + 0.4 * smoothstep(0.0, 0.25, row)), 0.75, far);
      c = vec3(0.1, 0.115, 0.14) * (0.8 + 0.4 * grain) * (light * 1.5 + 0.015) * tile;
    } else if (mat < 3.5) {
      vec2 q = f / size - 0.5;
      float ribs = bar(f.y / size.y, 6.0, 0.018, px.y / size.y) * 0.45 * (1.0 - far);
      c = mix(LAMP * 0.75, vec3(1.0, 0.62, 0.24), smoothstep(0.5, 0.05, length(q * vec2(1.2, 0.9)))) * (1.0 - ribs) * mix(0.12, 1.25, awake) * flick;
      ink *= 0.4;
    } else if (mat < 4.5) c = vec3(0.5, 0.05, 0.028) * (0.75 + 0.5 * grain) * (light + 0.03) * corner;
    else {
      float seam = bar(f.x / size.x, 3.0, 0.006, px.x) * (1.0 - far);
      c = vec3(0.46, 0.32, 0.13) * (0.8 + 0.4 * texture2D(uNoise, f * vec2(1.0, 14.0)).g) * light * (1.0 - seam * 0.75);
    }
    c = mix(c, vec3(0.006, 0.003, 0.004), ink);

    c = mix(c, away, fog);
    gl_FragColor = vec4(min(grade(c), vec3(3.0)) * dim * (1.0 + uFlash * 0.25), 1.0);
  }
`;

export const deepVertex = /* glsl */ `
  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
export const deepFragment = /* glsl */ `
  ${HAZE}
  void main() {
    vec2 s = gl_FragCoord.xy / uRes * 2.0 - 1.0;
    gl_FragColor = vec4(grade(haze(s)) * uLevel * focus(s), 1.0);
  }
`;
