/** Darks fall away and colours deepen. */
const finish = /* glsl */ `
vec4 finish(vec3 c) {
  c = max(mix(vec3(dot(c, vec3(.3, .55, .15))), c, 1.05), 0.);
  return vec4(c * 1.4 * (c + .007) / (c + .062), 1.);
}
`;

/**
 * Once everything in the castle is drawn, one sheet over all of it darkens what stands behind the
 * page's words. Done here a single time, instead of in every room for every pixel.
 */
export const veilFragment = /* glsl */ `
uniform vec4 uShade;     // darker behind the words: centre x, width, how much, all over
uniform vec4 uVeil;      // darker above and below: how much, where it ends, how much, where it ends
uniform float uDark;
varying vec2 vAt;
void main() {
  vec2 s = vAt * .5 + .5;
  float shade = uShade.z * (1. - smoothstep(0., uShade.y, abs(s.x - uShade.x)));
  float veil = max(uVeil.x * smoothstep(uVeil.y, 1., s.y), uVeil.z * smoothstep(uVeil.w, 0., s.y));
  gl_FragColor = vec4(vec3((1. - shade) * (1. - veil) * uShade.w * uDark), 1.);
}`;

/** Everything is placed around the castle's own camera, so it can fly without moving the sword. */
export const vertex = /* glsl */ `
attribute vec4 aAt;     // metres * 2048; 0 wood, 1 paper, 2 lantern, 3 far lantern
attribute vec4 aFace;   // normal; gloss, or how bright a lantern is
attribute vec2 aSheet;
attribute vec2 aLight;
attribute vec2 aSlide;  // where a sliding door goes when it opens
attribute vec4 iAt;     // from the eye; size
attribute vec4 iTurn;
attribute vec4 iLife;   // doors open, lamps, colour, flash
uniform mat3 uEye;
uniform vec4 uLens;
uniform vec2 uShift;
uniform float uPixel;
uniform vec3 uDim[3];
uniform vec3 uBright[3];
uniform vec3 uAbove;
uniform vec3 uBelow;
uniform vec3 uAhead;
uniform vec3 uMistUp;
uniform vec3 uMistDown;
uniform vec3 uMistFar;
uniform vec3 uMistLamp;
uniform vec4 uShaft;    // the eye across the shaft, half its width, the eye's height, how lit
uniform float uThick;
varying vec4 vMap;
varying vec3 vSky;
varying vec3 vView;
varying vec4 vMist;
flat varying vec4 vLife;  // open, lamps, gloss, kind
flat varying vec3 vDim;
flat varying vec3 vBright;
#ifdef NEAR
varying vec3 vLocal;
varying vec3 vRay;
varying vec3 vFace;
flat varying vec3 vUp;
#endif
#ifdef MIRROR
uniform float uFloor;   // the polished floor, seen from the eye
varying float vOver;
#endif

vec3 turn(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }

void main() {
  float kind = aAt.w;
  vec3 p = aAt.xyz / 2048.;
  vec2 slide = aSlide / 2048.;
  if (kind < 2.5) p.xz += slide * iLife.x;
  vec3 world = turn(iTurn, p * iAt.w) + iAt.xyz;
#ifdef MIRROR
  vOver = world.y - uFloor;
  world.y = 2. * uFloor - world.y;
#endif
  vec3 at = uEye * world;
  if (kind > 2.5) at.xy += sign(slide) * max(abs(slide), vec2(uPixel * -at.z));
  gl_Position = vec4(at.x * uLens.x - uShift.x * at.z, at.y * uLens.y - uShift.y * at.z, at.z * uLens.z + uLens.w, -at.z);

  vec3 n = turn(iTurn, aFace.xyz);
  vMap = vec4(aSheet / 8192., aLight);
  int hue = int(iLife.z + .5);
  vDim = uDim[hue];
  vBright = uBright[hue];
  vLife = vec4(iLife.x, iLife.y, aFace.w, kind);
  vView = at;
  vSky = mix(uBelow, uAbove, n.y * .5 + .5) + uAhead * max(n.z, 0.);

  float far = length(world);
  vec3 dir = world / far;
  float thick = far * uThick;
  float fog = 1. - exp(-thick * thick);
  vec3 mist = mix(uMistDown, uMistUp, smoothstep(-.55, .55, dir.y));
  mist += uMistFar * exp(-dot(dir.xy, dir.xy) * 5.);
  float side = smoothstep(.45, 1.05, abs(world.x + uShaft.x) / uShaft.y);
  mist += uMistLamp * side * uShaft.w * (.65 + .35 * sin((world.y + uShaft.z) * .37 + world.x * .1)) * (1. - .8 * smoothstep(.1, 1., abs(dir.y)));
  vMist = vec4(mist, fog);
#ifdef NEAR
  vLocal = p;
  vec4 back = vec4(-iTurn.xyz, iTurn.w);
  vRay = turn(back, world) / iAt.w;
  vFace = uEye * n;
  vUp = aFace.xyz;
#endif
}`;

export const fragment = finish + /* glsl */ `
uniform sampler2D uWood;
uniform sampler2D uLight;
uniform float uLamp;
uniform float uBias;
uniform float uPaper;     // how much light the paper lets through
uniform vec3 uFire[2];
uniform vec3 uFireTone[2];
uniform vec4 uRoom;      // where the paper wall stands, the back wall, the floor, 1 if it has them
uniform vec4 uLamps[6];
varying vec4 vMap;
varying vec3 vSky;
varying vec3 vView;
varying vec4 vMist;
flat varying vec4 vLife;
flat varying vec3 vDim;
flat varying vec3 vBright;
#ifdef NEAR
varying vec3 vLocal;
varying vec3 vRay;
varying vec3 vFace;
flat varying vec3 vUp;
#endif

#ifdef MIRROR
varying float vOver;
#endif

#ifdef NEAR
uniform sampler2D uShine; // the castle all round, as polished things see it
uniform mat3 uEye;
vec3 shine(vec3 d, float rough) {
  vec3 s = textureLod(uShine, vec2(atan(d.x, -d.z) * .15915 + .5, .5 - asin(clamp(d.y, -1., 1.)) * .31831), rough).rgb;
  return s * s;
}
float tall(vec3 c) { return dot(c, vec3(.45, .4, .15)); }
/** Joints and grain stand out: the painted wood tells how high it is. */
vec3 relief(vec3 n, float h) {
  float hx = tall(texture2D(uWood, vMap.xy + dFdx(vMap.xy), uBias).rgb) - h, hy = tall(texture2D(uWood, vMap.xy + dFdy(vMap.xy), uBias).rgb) - h;
  vec3 sx = dFdx(vView), sy = dFdy(vView), a = cross(sy, n), b = cross(n, sx);
  float det = dot(sx, a);
  return normalize(abs(det) * n - sign(det) * (hx * a + hy * b) * .035);
}
#endif

/** Lamplight on old wood: ember red where it is faint, gold where it is strong. */
vec3 warm(float l) { return l * mix(vDim, vBright, smoothstep(0., 1.1, l)); }

void main() {
#ifdef MIRROR
  if (vOver < 0.) discard;
#endif
  vec3 wood = texture2D(uWood, vMap.xy, uBias).rgb;
  vec3 c;
  if (vLife.w > 1.5) {
    c = pow(wood, vec3(1.2)) * vBright * vec3(1., .88, .74) * vLife.z * vLife.y * uLamp;
    if (vLife.w > 2.5) c *= .75;
#ifdef NEAR
    // the flame inside shows through where we look straight at the paper; the sides sink to ember
    float face = abs(dot(normalize(vFace), normalize(vView)));
    c *= mix(vec3(.5, .26, .16), vec3(1.1), smoothstep(.1, .9, face));
#endif
  } else {
    vec3 l = texture2D(uLight, vMap.zw).rgb;
    l *= l;
    float lamp = mix(l.g, l.r, vLife.x) * 4. * vLife.y;
    vec3 light = warm(lamp) + l.b * vSky * (1. - .8 * vLife.w);
    // paper lets the lamps behind it through: closed rooms glow like lanterns
    float paper = step(.5, vLife.w);
    light += paper * vBright * vLife.y * uPaper * (.55 + .45 * smoothstep(0., .5, lamp));
#ifdef NEAR
    vec3 n = normalize(vFace);
    if (vLife.w < .5) n = relief(n, tall(wood));
    float air = l.b * .75 + .25;
    for (int i = 0; i < 2; i++) {
      vec3 d = uFire[i] - vView;
      float a = dot(d, d);
      light += uFireTone[i] * air * (max(dot(n, d) / sqrt(a), 0.) * .85 + .15) / (1. + a * .022);
    }
#endif
    c = wood * light;
#ifdef NEAR
    if (vLife.w < .5) {
      // lacquer, gold and waxed wood mirror the lamps around them, the more the flatter we look at them
      vec3 v = normalize(vView);
      float flat_ = pow(1. - clamp(abs(dot(n, v)), 0., 1.), 4.);
      vec3 s = shine(reflect(v, n) * uEye, mix(5., 1.4, vLife.z));
      c += s * (.03 + .55 * flat_) * (.22 + .95 * vLife.z) * (.4 + .8 * min(lamp, 1.)) * vLife.y * mix(vec3(1.), min(wood * 4., 1.4), .55);
    }
    if (vLife.z > .5 && vUp.y > .9) {
      // polished boards: the paper wall and the lanterns stand on their heads in them
      vec3 d = normalize(vec3(vRay.x, -vRay.y, vRay.z));
      float grain = wood.r * 6. - .3;
      d.x += (fract(floor(vLocal.z * 5.5) * .37) - .5) * .05;
      float fres = .05 + .95 * pow(1. - d.y, 4.);
      float seen = 0.;
      if (uRoom.w > .5) {
        float wall = d.z < 0. ? (vLocal.z > uRoom.x ? uRoom.x : uRoom.y) : (vLocal.z < uRoom.x ? uRoom.x : 99.);
        vec3 h = vLocal + d * ((wall - vLocal.z) / d.z);
        float up = h.y - uRoom.z;
        float far = clamp((wall - vLocal.z) / d.z * .12, .03, .6);
        float paper = smoothstep(.3 - far, .3 + far, up) * (1. - smoothstep(1.9 - far, 1.9 + far, up));
        paper += .6 * smoothstep(2.1 - far, 2.1 + far, up) * (1. - smoothstep(2.65 - far, 2.65 + far, up));
        float bay = abs(fract(h.x / 1.8 + .5) - .5) * 1.8;
        seen = paper * smoothstep(0., .12 + far, bay) * (wall > 50. ? 0. : .75);
      }
      float spark = 0.;
      for (int i = 0; i < 6; i++) {
        vec3 to = uLamps[i].xyz - vLocal;
        float along = dot(to, d);
        vec3 miss = to - d * along;
        miss.y *= .28;
        spark += step(0., along) * uLamps[i].w / (.012 + dot(miss, miss) * 3.);
      }
      c += (warm(seen * vLife.y) + vBright * min(spark * .02, 3.) * vLife.y) * fres * clamp(grain, .35, 1.3) * .9;
      c += vMist.rgb * fres * .5;
      vec3 r = reflect(normalize(vView), n);
      for (int i = 0; i < 2; i++) c += uFireTone[i] * pow(max(dot(r, normalize(uFire[i] - vView)), 0.), 14.) * fres * 1.2;
    } else if (vLife.z > .2) {
      float rim = pow(1. - abs(dot(n, normalize(vView))), 3.) * vLife.z;
      c += rim * (vSky * .5 + warm(lamp * .5) * .4) * .6;
    }
#endif
  }
  c = mix(c, vMist.rgb, vMist.a);
#ifdef MIRROR
  gl_FragColor = vec4(c, 1.);
#else
  gl_FragColor = finish(c);
#endif
}`;

/** What lies behind everything: mist, blue above and ember red below. */
export const skyVertex = /* glsl */ `
varying vec2 vAt;
void main() { vAt = position.xy; gl_Position = vec4(position.xy, 1., 1.); }`;
export const skyFragment = finish + /* glsl */ `
uniform mat3 uEye;
uniform vec4 uLens;
uniform vec2 uShift;
uniform vec3 uMistUp;
uniform vec3 uMistDown;
uniform vec3 uMistFar;
varying vec2 vAt;
void main() {
  vec3 dir = normalize(vec3((vAt - uShift) / uLens.xy, -1.) * uEye);
  vec3 c = mix(uMistDown, uMistUp, smoothstep(-.55, .55, dir.y)) + uMistFar * exp(-dot(dir.xy, dir.xy) * 5.);
  gl_FragColor = finish(c);
}`;

/** The great floor: polished boards that carry the lamps, the fire and the blade upside down. */
export const floorVertex = /* glsl */ `
attribute vec4 iAt;    // from the eye; seed
attribute vec4 iTurn;
uniform mat3 uEye;
uniform vec4 uLens;
uniform vec2 uShift;
varying vec3 vWorld;
varying vec3 vView;
varying vec2 vWood;
varying vec2 vBoard;
flat varying vec3 vFace;
flat varying float vUnder;
vec3 turn(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main() {
  vUnder = step(normal.y, -.5);
  vec3 world = turn(iTurn, position) + iAt.xyz;
  vec3 at = uEye * world;
  gl_Position = vec4(at.x * uLens.x - uShift.x * at.z, at.y * uLens.y - uShift.y * at.z, at.z * uLens.z + uLens.w, -at.z);
  vWorld = world;
  vView = at;
  vWood = vec2(uv.x + floor(iAt.w * 97.) / 7., uv.y);
  vBoard = vec2(position.x, position.z);
  vFace = turn(iTurn, normal);
}`;
export const floorFragment = finish + /* glsl */ `
uniform sampler2D uWood;
uniform float uBias;
uniform sampler2D uMirror;
uniform mat3 uEye;
uniform vec3 uAbove;
uniform vec3 uDim[3];
uniform vec3 uBright[3];
uniform vec3 uFire[2];
uniform vec3 uFireTone[2];
uniform vec4 uLampAt[LAMPS]; // standing lamps, from the eye; how bright
uniform vec3 uBlade[2];    // both ends of the sword, in front of the eye
uniform vec3 uBladeTone;
uniform vec3 uMistUp;
uniform vec3 uMistDown;
uniform vec3 uMistFar;
uniform float uThick;
uniform vec2 uScreen;
varying vec3 vWorld;
varying vec3 vView;
varying vec2 vWood;
varying vec2 vBoard;
flat varying vec3 vFace;
flat varying float vUnder;

void main() {
  vec3 wood = texture2D(uWood, vWood, uBias).rgb;
  if (vUnder > .5) {
    // red lacquer and gold waves
    vec2 g = vBoard * vec2(1.1, 2.2);
    g.x += step(.5, fract(g.y * .5)) * .5;
    float w = length(vec2(fract(g.x) - .5, fract(g.y) * .8));
    float line = smoothstep(.05, .02, abs(fract(w * 3.2) - .5) * .3);
    vec2 e = abs(vBoard) / 1.8;
    line = max(line * step(max(e.x, e.y), .9), smoothstep(.95, .965, max(e.x, e.y)));
    wood = mix(vec3(.16, .004, .008), vec3(.5, .22, .04), line);
  }
  vec3 n = normalize(vFace);
  vec3 light = uAbove * (.06 + .1 * n.y);
  for (int i = 0; i < LAMPS; i++) {
    vec3 d = uLampAt[i].xyz - vWorld;
    float a = dot(d, d);
    float l = uLampAt[i].w * (max(dot(n, d), 0.) / sqrt(a) * .8 + .2) * 6. / (1.2 + a * 1.5);
    light += l * mix(uDim[0], uBright[0], smoothstep(0., .8, l));
  }
  vec3 nv = uEye * n;
  for (int i = 0; i < 2; i++) {
    vec3 d = uFire[i] - vView;
    float a = dot(d, d);
    light += uFireTone[i] * (max(dot(nv, d), 0.) / sqrt(a) * .85 + .15) / (1. + a * .075);
  }
  // the blade is a lamp too, a cold one
  vec3 e = uBlade[1] - uBlade[0];
  vec3 w = vView - uBlade[0];
  float ee = dot(e, e), ew = dot(e, w);
  vec3 near = uBlade[0] + e * clamp(ew / ee, 0., 1.) - vView;
  float nn = dot(near, near);
  light += uBladeTone * (max(dot(nv, near), 0.) / sqrt(nn) * .8 + .2) * (7. - 6. * vUnder) / (1.5 + nn);
  vec3 c = wood * light * .7;
  vec2 s = gl_FragCoord.xy / uScreen;
  float far = length(vWorld);
  vec3 dir = vWorld / far;
  if (n.y > .5) {
    float face = clamp(-dot(dir, n), 0., 1.);
    float fres = .15 + .8 * pow(1. - face, 2.7);
    float grain = clamp(.55 + wood.r * 5., .4, 1.25);
    float board = fract(sin(floor(vBoard.y * 5.6) * 12.99 + floor(vWood.x * 7.) * 78.2) * 43758.5);
    vec2 m = s + vec2((board - .5) * .0045 + n.x * .12, (wood.r - .12) * .009 + n.z * .1);
    // drawn out towards us, the way polish smears a light
    vec3 r = texture2D(uMirror, m).rgb * .26;
    for (int i = 1; i <= LOOKS; i++) {
      float s = float(i) / float(LOOKS);
      float k = s * s * .09;
      r += (texture2D(uMirror, m + vec2(0., k)).rgb + texture2D(uMirror, m - vec2(0., k * 1.5)).rgb) * (.48 - s * .19) / float(LOOKS);
    }
    c += r * r / (r + .035) * fres * grain * 3.4;
    // lacquer keeps the colour of a light that wood would swallow
    c += uBladeTone * grain * (.3 + 2. * fres) * .9 / (2. + nn * nn * .05);
    // the sword and the fire
    vec3 v = normalize(vView);
    vec3 b = reflect(v, nv);
    float bb = dot(b, e), bw = dot(b, w);
    float k = clamp((ew - bb * bw) / max(ee - bb * bb, .001), 0., 1.);
    vec3 q = uBlade[0] + e * k - vView;
    float t = max(dot(q, b), 0.);
    vec3 miss = q - b * t;
    miss.y *= .3;
    c += uBladeTone * grain * (fres * 1.5 + .12) * (.022 / (.014 + dot(miss, miss) * .6));
    for (int i = 0; i < 2; i++) {
      vec3 d = uFire[i] - vView;
      vec3 o = d - b * max(dot(d, b), 0.);
      c += uFireTone[i] * grain * (fres + .05) * .5 / (.5 + dot(o, o));
    }
  }
  float thick = far * uThick;
  float fog = 1. - exp(-thick * thick);
  c = mix(c, mix(uMistDown, uMistUp, smoothstep(-.55, .55, dir.y)) + uMistFar * exp(-dot(dir.xy, dir.xy) * 5.), fog);
  gl_FragColor = finish(c);
}`;

/** Folded paper: cranes and parasols. The shape's own code folds it (`p`) and paints it. */
export const paperVertex = (fold: string) => /* glsl */ `
attribute vec3 aFold;
attribute vec4 iAt;    // from the eye; size
attribute vec4 iTurn;
attribute vec4 iLife;
uniform mat3 uEye;
uniform vec4 uLens;
uniform vec2 uShift;
varying vec3 vWorld;
varying vec3 vView;
varying vec3 vFold;
flat varying vec4 vLife;
#ifdef MIRROR
uniform float uFloor;
varying float vOver;
#endif
vec3 turn(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
vec3 folded(vec3 p, vec3 f, vec4 life) {${fold}
  return p;
}
void main() {
  vec3 world = turn(iTurn, folded(position, aFold, iLife) * iAt.w) + iAt.xyz;
#ifdef MIRROR
  vOver = world.y - uFloor;
  world.y = 2. * uFloor - world.y;
#endif
  vec3 at = uEye * world;
  gl_Position = vec4(at.x * uLens.x - uShift.x * at.z, at.y * uLens.y - uShift.y * at.z, at.z * uLens.z + uLens.w, -at.z);
  vWorld = world;
  vView = at;
  vFold = aFold;
  vLife = iLife;
}`;
export const paperFragment = (paint: string) => finish + /* glsl */ `
uniform mat3 uEye;
uniform vec3 uFire[2];
uniform vec3 uFireTone[2];
uniform vec3 uMistUp;
uniform vec3 uMistDown;
uniform vec3 uMistFar;
uniform float uThick;
varying vec3 vWorld;
varying vec3 vView;
varying vec3 vFold;
flat varying vec4 vLife;
#ifdef MIRROR
varying float vOver;
#endif
vec3 painted(vec3 f, vec4 life, out float glow) {${paint}
}
void main() {
#ifdef MIRROR
  if (vOver < 0.) discard;
#endif
  float glow;
  vec3 dye = painted(vFold, vLife, glow);
  float far = length(vWorld);
  vec3 dir = vWorld / far;
  // every fold catches the light on its own
  vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  if (dot(n, dir) > 0.) n = -n;
  vec3 light = mix(vec3(.42, .11, .03), vec3(.05, .17, .6), n.y * .5 + .5) + vec3(.07, .05, .045);
  light += vec3(1.05, .72, .4) * pow(max(dot(n, vec3(.55, .25, .8)), 0.), 3.);
  vec3 nv = uEye * n;
  for (int i = 0; i < 2; i++) {
    vec3 d = uFire[i] - vView;
    float a = dot(d, d);
    light += uFireTone[i] * (max(dot(nv, d), 0.) / sqrt(a) * .7 + .3) / (1. + a * .05);
  }
  light += glow * vec3(1.25, 1.02, .8);
  vec3 c = dye * light / (1. + .32 * light); // bright, but the folds stay visible
  float thick = far * uThick;
  float fog = 1. - exp(-thick * thick);
  c = mix(c, mix(uMistDown, uMistUp, smoothstep(-.55, .55, dir.y)) + uMistFar * exp(-dot(dir.xy, dir.xy) * 5.), fog);
#ifdef MIRROR
  gl_FragColor = vec4(c, 1.);
#else
  gl_FragColor = finish(c);
#endif
}`;

/** Light without a surface: it is added to the picture, sinks into the mist and hides behind what stands in front. */
export const glowVertex = /* glsl */ `
attribute vec4 iAt;    // from the eye; what it is
attribute vec4 iU;     // half of it sideways; its own number
attribute vec4 iV;     // half of it upwards; seed
attribute vec4 iTone;
uniform mat3 uEye;
uniform vec4 uLens;
uniform vec2 uShift;
uniform float uThick;
varying vec2 vAt;
flat varying vec4 vKind;  // what it is, its own number, seed
flat varying vec3 vTone;
void main() {
  vec3 world = iAt.xyz + iU.xyz * position.x + iV.xyz * position.y;
  vec3 at = uEye * world;
  gl_Position = vec4(at.x * uLens.x - uShift.x * at.z, at.y * uLens.y - uShift.y * at.z, at.z * uLens.z + uLens.w, -at.z);
  vAt = position.xy;
  vKind = vec4(iAt.w, iU.w, iV.w, 0.);
  float thick = length(iAt.xyz) * uThick;
  vTone = iTone.rgb * exp(-thick * thick * .7);
}`;
export const glowFragment = /* glsl */ `
varying vec2 vAt;
flat varying vec4 vKind;
flat varying vec3 vTone;
float lane(float n) { return fract(sin(n * 91.7 + 3.1) * 4375.5); }
void main() {
  int kind = int(vKind.x + .5);
  float r = length(vAt);
  vec3 c = vec3(0.);
  if (kind == 0) c = vTone * pow(max(1. - r, 0.), 3.);
  else if (kind == 1) {
    // a shock ring, thin and hot outside, soft inside
    float edge = smoothstep(.98, .93, r) * smoothstep(.72, .93, r);
    float ray = .75 + .25 * lane(floor(atan(vAt.y, vAt.x) * 11.));
    c = vTone * (edge * ray + .05 * smoothstep(.3, .9, r) * step(r, .95));
  } else if (kind == 2) {
    float x = abs(vAt.x);
    c = vTone * (1. - x) * smoothstep(-1., .8, vAt.y) * smoothstep(1., .85, vAt.y);
  } else if (kind == 3) {
    // a crescent: white heat on its edge, then the element, then loose brush strands
    float x = vAt.x;
    float thick = .62 * pow(max(1. - x * x, 0.), 1.15) + .0001;
    float f = (.82 - 1.05 * x * x - vAt.y) / thick; // 0 on the outer edge, 1 on the inner one
    float w = fwidth(f) + .002;
    float s = x * 17. + vKind.z * 31.;
    float end = .35 + .75 * lane(floor(s)) - pow(abs(fract(s) - .5) * 2., 2.) * .3;
    float inside = smoothstep(-w, w, f) * smoothstep(1., .92, abs(x));
    float body = inside * smoothstep(end + .12, end - .12, f);
    vec3 hot = mix(vec3(1.), vTone / max(max(vTone.r, max(vTone.g, vTone.b)), .001), smoothstep(.04, .3, f + vKind.y * .2));
    float most = max(vTone.r, max(vTone.g, vTone.b));
    c = hot * most * body * mix(1.25, .5, smoothstep(0., .8, f));
    c += vTone * .35 * inside * exp(-max(f, 0.) * 2.2);
  } else {
    // light that falls out of an open room: strongest at the door, gone at its far end
    float y = vAt.y * .5 + .5;
    float x = abs(vAt.x) / mix(.62, 1., y);
    c = vTone * pow(1. - y, 1.7) * smoothstep(1., .35, x);
  }
  gl_FragColor = vec4(c, 0.);
}`;
