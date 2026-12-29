import * as THREE from "three";

/*
 * The last steps of every picture. The 3D is drawn with as many pixels as the device can keep up with, and
 * rebuilt here at the full sharpness of the screen: edges are followed instead of smeared. Then come the
 * glow and a darker rim. All in one place, so a phone has few pictures to pass around.
 *
 * `rebuilt` follows the edge-adaptive upsampling of AMD FidelityFX Super Resolution 1.0:
 *
 *   Copyright (c) 2021 Advanced Micro Devices, Inc. All rights reserved.
 *   Permission is hereby granted, free of charge, to any person obtaining a copy of this software and
 *   associated documentation files (the "Software"), to deal in the Software without restriction, including
 *   without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 *   copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the
 *   following conditions: The above copyright notice and this permission notice shall be included in all copies
 *   or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
 *   EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A
 *   PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR
 *   ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 *   OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 */

const corners = /* glsl */ `
varying vec2 vUv;
void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }`;

/** Each step of the glow is half as big as the one before. The first one keeps only what is bright. */
const down = /* glsl */ `
uniform sampler2D uPicture;
uniform vec2 uTexel;
varying vec2 vUv;
vec3 at(float x, float y) {
  vec3 c = texture2D(uPicture, vUv + vec2(x, y) * uTexel).rgb;
#ifdef FIRST
  c *= smoothstep(.55, .8, dot(c, vec3(.2126, .7152, .0722)));
#endif
  return c;
}
void main() {
  vec3 c = .125 * (at(-1., 1.) + at(1., 1.) + at(-1., -1.) + at(1., -1.));
  c += .0555555 * (at(-2., 2.) + at(0., 2.) + at(2., 2.) + at(-2., 0.) + at(0., 0.) + at(2., 0.) + at(-2., -2.) + at(0., -2.) + at(2., -2.));
  gl_FragColor = vec4(c, 1.);
}`;

const up = /* glsl */ `
uniform sampler2D uPicture;
uniform sampler2D uBase;
uniform vec2 uTexel;
varying vec2 vUv;
vec3 at(float x, float y) { return texture2D(uPicture, vUv + vec2(x, y) * uTexel).rgb; }
void main() {
  vec3 c = .0625 * (at(-1., 1.) + at(1., 1.) + at(-1., -1.) + at(1., -1.)) + .125 * (at(-1., 0.) + at(1., 0.) + at(0., -1.) + at(0., 1.)) + .25 * at(0., 0.);
  gl_FragColor = vec4(mix(texture2D(uBase, vUv).rgb, c, .76), 1.);
}`;

const last = /* glsl */ `
uniform sampler2D uPicture;
uniform sampler2D uGlow;
uniform vec2 uSize;     // of the picture
uniform float uSplit;   // how far colours come apart at speed
varying vec2 vUv;

// brightness as the eye sees it: edges look the same in the light and in the dark
vec3 seen(vec3 c) { return sqrt(clamp(c, 0., 1.)); }

#ifdef REBUILD
vec3 at(ivec2 p) { return seen(texelFetch(uPicture, clamp(p, ivec2(0), ivec2(uSize) - 1), 0).rgb); }
float light(vec3 c) { return c.g + .5 * (c.r + c.b); }
/** One pixel of the original, weighed by where it lies along and across the edge. */
void tap(inout vec3 sum, inout float all, vec2 off, vec2 dir, vec2 len, float lob, float clp, vec3 c) {
  vec2 v = vec2(dot(off, dir), dot(off, vec2(-dir.y, dir.x))) * len;
  float d = min(dot(v, v), clp);
  float b = .4 * d - 1., a = lob * d - 1.;
  float w = (1.5625 * b * b - .5625) * a * a;
  sum += c * w;
  all += w;
}
/** Which way the edge runs through one of the four middle pixels, and how much of an edge it is. */
void along(inout vec2 dir, inout float len, float w, float a, float b, float c, float d, float e) {
  vec2 step = vec2(d - b, e - a);
  dir += step * w;
  vec2 most = max(vec2(max(abs(d - c), abs(c - b)), max(abs(e - c), abs(c - a))), 1e-4);
  vec2 l = clamp(abs(step) / most, 0., 1.);
  len += dot(l, l) * w;
}
vec3 rebuilt() {
  vec2 p = vUv * uSize - .5, f = fract(p);
  ivec2 o = ivec2(floor(p));
  vec3 e = at(o), g = at(o + ivec2(1, 0)), j = at(o + ivec2(0, 1)), k = at(o + ivec2(1, 1));
  vec3 lo = min(min(e, g), min(j, k)), hi = max(max(e, g), max(j, k));
  // most of the picture is even: nothing to rebuild there
  if (dot(hi - lo, vec3(1.)) < .03) return mix(mix(e, g, f.x), mix(j, k, f.x), f.y);
  vec3 b = at(o + ivec2(0, -1)), c = at(o + ivec2(1, -1)), d = at(o + ivec2(-1, 0)), h = at(o + ivec2(2, 0));
  vec3 i = at(o + ivec2(-1, 1)), l = at(o + ivec2(2, 1)), n = at(o + ivec2(0, 2)), q = at(o + ivec2(1, 2));
  float le = light(e), lg = light(g), lj = light(j), lk = light(k);
  vec2 dir = vec2(0.);
  float len = 0.;
  along(dir, len, (1. - f.x) * (1. - f.y), light(b), light(d), le, lg, lj);
  along(dir, len, f.x * (1. - f.y), light(c), le, lg, light(h), lk);
  along(dir, len, (1. - f.x) * f.y, le, light(i), lj, lk, light(n));
  along(dir, len, f.x * f.y, lg, lj, lk, light(l), light(q));
  float dd = dot(dir, dir);
  dir = dd < 1. / 32768. ? vec2(1., 0.) : dir * inversesqrt(dd);
  len *= .5;
  len *= len;
  vec2 wide = vec2(1. + (1. / max(abs(dir.x), abs(dir.y)) - 1.) * len, 1. - .5 * len);
  float lob = .5 - .29 * len, clp = 1. / lob;
  vec3 sum = vec3(0.);
  float all = 0.;
#define TAP(x, y, v) tap(sum, all, vec2(x, y) - f, dir, wide, lob, clp, v);
  TAP(0., 0., e) TAP(1., 0., g) TAP(0., 1., j) TAP(1., 1., k) TAP(0., -1., b) TAP(1., -1., c)
  TAP(-1., 0., d) TAP(2., 0., h) TAP(-1., 1., i) TAP(2., 1., l) TAP(0., 2., n) TAP(1., 2., q)
  vec3 r = sum / all;
  // and a little more bite: away from the mean of what lies around
  r += (r - (e + g + j + k + b + c + d + h + i + l + n + q) / 12.) * .35;
  vec3 room = (hi - lo) * .042;
  return clamp(r, lo - room, hi + room);
}
#else
vec3 rebuilt() { return seen(texture2D(uPicture, vUv).rgb); }
#endif

void main() {
  vec3 c = max(rebuilt(), 0.);
  if (uSplit > .0003) {
    vec2 s = vec2(uSplit, uSplit * .6);
    c.r = seen(texture2D(uPicture, vUv + s).rgb).r;
    c.b = seen(texture2D(uPicture, vUv - s).rgb).b;
  }
  c *= c;
  vec3 glow = texture2D(uGlow, vUv).rgb * 1.1;
  c += glow - min(c * glow, 1.);
  c *= smoothstep(.8, .1598, distance(vUv, vec2(.5)) * .92);
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
  // a grain too fine to see keeps dark skies free of stripes
  gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
}`;

const LEVELS = 5; // of the glow

export class Finish {
  /** Whether this device can smooth edges while it draws. */
  readonly canSmooth: boolean;
  private main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  private downs: THREE.WebGLRenderTarget[];
  private ups: THREE.WebGLRenderTarget[];
  private scene = new THREE.Scene();
  private camera = new THREE.Camera();
  private sheet: THREE.Mesh;
  private first: THREE.ShaderMaterial;
  private down: THREE.ShaderMaterial;
  private up: THREE.ShaderMaterial;
  private plain: THREE.ShaderMaterial;
  private sharp: THREE.ShaderMaterial;

  constructor(private gl: THREE.WebGLRenderer) {
    const g = gl.getContext() as WebGL2RenderingContext;
    const samples = g.getInternalformatParameter(g.RENDERBUFFER, g.RGBA16F, g.SAMPLES) as Int32Array | null;
    this.canSmooth = !!samples && Array.prototype.includes.call(samples, 4);
    const target = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    this.downs = Array.from({ length: LEVELS }, target);
    this.ups = Array.from({ length: LEVELS - 1 }, target);
    const make = (fragmentShader: string, defines: Record<string, number> = {}, uniforms: Record<string, THREE.IUniform> = {}) =>
      new THREE.ShaderMaterial({
        vertexShader: corners,
        fragmentShader,
        defines,
        uniforms: { uPicture: { value: null }, uTexel: { value: new THREE.Vector2() }, ...uniforms },
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      });
    this.first = make(down, { FIRST: 1 });
    this.down = make(down);
    this.up = make(up, {}, { uBase: { value: null } });
    const shared = { uGlow: { value: this.ups[0].texture }, uSize: { value: new THREE.Vector2() }, uSplit: { value: 0 } };
    this.plain = make(last, {}, shared);
    this.sharp = make(last, { REBUILD: 1 }, shared);
    const g3 = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.sheet = new THREE.Mesh(g3, this.plain);
    this.sheet.frustumCulled = false;
    this.scene.add(this.sheet);
  }

  /** `w` and `h`: how many pixels the 3D is drawn with. */
  setSize(w: number, h: number, smooth: boolean) {
    const { main, downs, ups } = this;
    const samples = smooth && this.canSmooth ? 4 : 0;
    if (main.samples !== samples) {
      main.samples = samples;
      main.dispose();
    }
    if (main.width === w && main.height === h) return;
    main.setSize(w, h);
    downs.forEach((t, i) => t.setSize(Math.max(2, Math.round(w / 4 / 2 ** i)), Math.max(2, Math.round(h / 4 / 2 ** i))));
    ups.forEach((t, i) => t.setSize(downs[i].width, downs[i].height));
    (this.sharp.uniforms.uSize.value as THREE.Vector2).set(w, h);
  }

  /**
   * Has the graphics chip build all shaders, the scene's and these, while the page goes on. Whoever draws with one
   * that isn't ready stops the whole page until all of them are: on a slow phone that was more than a second.
   */
  warm(scene: THREE.Scene, camera: THREE.Camera) {
    const { gl, main, downs, ups, sheet } = this;
    const before = gl.getRenderTarget();
    gl.setRenderTarget(main); // what a shader looks like depends on where it draws
    const jobs = [gl.compileAsync(scene, camera)];
    const passes: [THREE.ShaderMaterial, THREE.WebGLRenderTarget | null][] = [[this.first, downs[0]], [this.down, downs[1]], [this.up, ups[0]], [this.plain, null], [this.sharp, null]];
    for (const [m, to] of passes) {
      sheet.material = m;
      gl.setRenderTarget(to);
      jobs.push(gl.compileAsync(this.scene, this.camera));
    }
    gl.setRenderTarget(before);
    return Promise.all(jobs);
  }

  private pass(m: THREE.ShaderMaterial, from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget | null, step = 1) {
    m.uniforms.uPicture.value = from.texture;
    (m.uniforms.uTexel.value as THREE.Vector2).set(step / from.width, step / from.height);
    this.sheet.material = m;
    this.gl.setRenderTarget(to);
    this.gl.render(this.scene, this.camera);
  }

  /** `sharp`: rebuild it at the screen's sharpness. `split`: how far the colours come apart, for speed. */
  render(scene: THREE.Scene, camera: THREE.Camera, sharp: boolean, split: number) {
    const { gl, main, downs, ups } = this;
    gl.setRenderTarget(main);
    gl.render(scene, camera);
    this.pass(this.first, main, downs[0], 2);
    for (let i = 1; i < LEVELS; i++) this.pass(this.down, downs[i - 1], downs[i]);
    for (let i = LEVELS - 2; i >= 0; i--) {
      this.up.uniforms.uBase.value = downs[i].texture;
      this.pass(this.up, i === LEVELS - 2 ? downs[LEVELS - 1] : ups[i + 1], ups[i]);
    }
    this.sharp.uniforms.uSplit.value = split;
    this.pass(sharp && gl.domElement.width > main.width * 1.04 ? this.sharp : this.plain, main, null);
  }

  dispose() {
    for (const t of [this.main, ...this.downs, ...this.ups]) t.dispose();
    for (const m of [this.first, this.down, this.up, this.plain, this.sharp]) m.dispose();
    this.sheet.geometry.dispose();
  }
}
