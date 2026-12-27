import * as THREE from "three";
import { paperFragment, paperVertex } from "./shader";

/** Folded paper, drawn many pieces at a time, with its reflection for the polished floor. */
export class Paper {
  mesh: THREE.Mesh;
  mirrored: THREE.Mesh;
  private data: Float32Array;
  private buffer: THREE.InstancedInterleavedBuffer;
  private n = 0;
  constructor(
    shape: { at: number[]; fold: number[] },
    code: { fold: string; paint: string },
    shared: Record<string, THREE.IUniform>,
    private max: number,
  ) {
    this.data = new Float32Array(max * 12);
    this.buffer = new THREE.InstancedInterleavedBuffer(this.data, 12).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedInterleavedBuffer;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(shape.at, 3));
    g.setAttribute("aFold", new THREE.Float32BufferAttribute(shape.fold, 3));
    g.setAttribute("iAt", new THREE.InterleavedBufferAttribute(this.buffer, 4, 0));
    g.setAttribute("iTurn", new THREE.InterleavedBufferAttribute(this.buffer, 4, 4));
    g.setAttribute("iLife", new THREE.InterleavedBufferAttribute(this.buffer, 4, 8));
    g.instanceCount = 0;
    const [mesh, mirrored] = [{}, { MIRROR: 1 }].map((defines) => {
      const m = new THREE.Mesh(
        g,
        new THREE.ShaderMaterial({
          vertexShader: paperVertex(code.fold),
          fragmentShader: paperFragment(code.paint),
          defines,
          side: THREE.DoubleSide,
          uniforms: shared,
        }),
      );
      m.frustumCulled = false;
      m.renderOrder = -9.8;
      return m;
    });
    this.mesh = mesh;
    this.mirrored = mirrored;
  }
  begin() {
    this.n = 0;
  }
  /** `a`..`d` mean what the shape's own code makes of them. */
  add(x: number, y: number, z: number, size: number, q: THREE.Quaternion, a: number, b: number, c: number, d: number) {
    if (this.n < this.max) this.data.set([x, y, z, size, q.x, q.y, q.z, q.w, a, b, c, d], this.n++ * 12);
  }
  end() {
    (this.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount = this.n;
    this.mesh.visible = this.mirrored.visible = this.n > 0;
    this.buffer.clearUpdateRanges();
    this.buffer.addUpdateRange(0, this.n * 12);
    this.buffer.needsUpdate = true;
  }
  dispose() {
    this.mesh.geometry.dispose();
    for (const m of [this.mesh, this.mirrored]) (m.material as THREE.Material).dispose();
  }
}

type P = [number, number, number];

/** A folded paper crane, a metre from wing to wing, flying towards +z. `fold.x` tells how far out on a wing. */
function crane() {
  const at: number[] = [];
  const fold: number[] = [];
  const face = (...p: [P, number][]) => {
    for (const [v, span] of p) {
      at.push(...v);
      fold.push(span, v[2], v[1]);
    }
  };
  const mix = (a: P, b: P, k: number): P => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  for (const s of [-1, 1]) {
    const nose: P = [0, 0.03, 0.17];
    const rump: P = [0, 0.03, -0.17];
    const belly: P = [0, -0.14, 0];
    const flank: P = [s * 0.075, -0.01, 0];
    face([nose, 0], [flank, 0], [belly, 0]);
    face([rump, 0], [belly, 0], [flank, 0]);
    face([nose, 0], [rump, 0], [flank, 0]);
    // the wing: broad at the root, a crease down its middle, a point at the end
    const front: P = [s * 0.04, 0.02, 0.16];
    const crease: P = [s * 0.04, 0.05, 0];
    const rear: P = [s * 0.04, 0.02, -0.16];
    const tip: P = [s * 0.64, 0.03, -0.05];
    const a = mix(front, tip, 0.5);
    const c = mix(crease, tip, 0.5);
    const b = mix(rear, tip, 0.5);
    face([front, 0], [a, s * 0.5], [c, s * 0.5]);
    face([front, 0], [c, s * 0.5], [crease, 0]);
    face([crease, 0], [c, s * 0.5], [b, s * 0.5]);
    face([crease, 0], [b, s * 0.5], [rear, 0]);
    face([a, s * 0.5], [tip, s], [c, s * 0.5]);
    face([c, s * 0.5], [tip, s], [b, s * 0.5]);
    // neck, bent head, tail
    face([[s * 0.026, 0, 0.13], 0], [[0, -0.09, 0.08], 0], [[0, 0.27, 0.4], 0]);
    face([[0, 0.27, 0.4], 0], [[s * 0.014, 0.23, 0.38], 0], [[0, 0.15, 0.54], 0]);
    face([[s * 0.026, 0, -0.13], 0], [[0, -0.09, -0.08], 0], [[0, 0.26, -0.46], 0]);
  }
  return { at, fold };
}

/** A paper parasol on its stick: `fold` is the angle, how far out, and 1 where the paper dips between two ribs. */
const RIBS = 16;
function parasol() {
  const at: number[] = [];
  const fold: number[] = [];
  const point = (a: number, t: number, dip: number, p: P = [0, 0, 0]) => {
    at.push(...p);
    fold.push(a, t, dip);
  };
  const rings = [0.05, 0.36, 0.7, 1];
  for (let i = 0; i < RIBS * 2; i++) {
    const a = (i / (RIBS * 2)) * Math.PI * 2;
    const b = ((i + 1) / (RIBS * 2)) * Math.PI * 2;
    const u = i % 2;
    const v = 1 - u;
    for (let r = 0; r < 3; r++) {
      const [s, t] = [rings[r], rings[r + 1]];
      point(a, s, u);
      point(a, t, u);
      point(b, t, v);
      point(a, s, u);
      point(b, t, v);
      point(b, s, v);
    }
  }
  // the stick and the cap: `t` below zero
  const tube = (y0: number, y1: number, r0: number, r1: number) => {
    for (let i = 0; i < 6; i++) {
      const [a, b] = [i, i + 1].map((k) => (k / 6) * Math.PI * 2);
      const p = (k: number, r: number, y: number): P => [Math.cos(k) * r, y, Math.sin(k) * r];
      for (const q of [p(a, r0, y0), p(b, r0, y0), p(b, r1, y1), p(a, r0, y0), p(b, r1, y1), p(a, r1, y1)]) point(0, -1, 0, q);
    }
  };
  tube(-0.95, 0.52, 0.018, 0.018);
  tube(-0.95, -0.75, 0.03, 0.03);
  tube(0.44, 0.64, 0.085, 0.012);
  return { at, fold };
}

const CRANE = {
  // life: how far the wings are up, glow, colour, 0
  fold: /* glsl */ `
  float s = abs(f.x);
  if (s > 0.) {
    float a = life.x * (.7 + .55 * s);
    vec2 d = vec2(abs(p.x) - .04, p.y - .02);
    p.x = sign(f.x) * (.04 + d.x * cos(a) - d.y * sin(a));
    p.y = .02 + d.x * sin(a) + d.y * cos(a);
  }`,
  paint: /* glsl */ `
  int hue = int(life.z + .5);
  vec3 dye = hue == 0 ? vec3(.93, .91, .88) : hue == 1 ? vec3(.88, .05, .03) : hue == 2 ? vec3(1., .62, .14) : vec3(.08, .36, 1.);
  // patterned paper: a pale border, and little waves on the coloured ones
  float s = abs(f.x);
  float wave = length(vec2(fract(s * 7. + step(.5, fract(f.y * 9.)) * .5) - .5, fract(f.y * 18.)) );
  if (hue > 0) dye = mix(dye, vec3(1., .9, .75), .4 * smoothstep(.05, .0, abs(wave - .5) - .03) * step(.04, s));
  glow = life.y * (.55 + .45 * s);
  return dye;`,
};
const PARASOL = {
  // life: how far it is open, glow, pattern, 0
  fold: /* glsl */ `
  if (f.y > 0.) {
    float open = life.x;
    float a = mix(.1, 1.2, open);
    float r = sin(a) * f.y * 1.3 * mix(1., mix(.3, .95, open), f.z);
    p = vec3(cos(f.x) * r, .52 - cos(a) * f.y * 1.3 + sin(3.14 * f.y) * .12 * open, sin(f.x) * r);
  }`,
  paint: /* glsl */ `
  if (f.y < 0.) { glow = .03; return vec3(.12, .05, .03); }
  int kind = int(life.z + .5);
  float t = f.y;
  float rib = abs(fract(f.x * ${(RIBS / (Math.PI * 2)).toFixed(4)} + .5) - .5) * t;
  vec3 dye;
  if (kind == 0) dye = mix(vec3(.85, .02, .03), vec3(1., .9, .78), smoothstep(.53, .55, t) * smoothstep(.71, .69, t));
  else if (kind == 1) dye = mix(vec3(.02, .1, .75), vec3(.75, .9, 1.), smoothstep(.01, .0, abs(fract(t * 3.2 - .1) - .5) - .07));
  else if (kind == 2) dye = mix(vec3(1., .9, .76), vec3(.9, .05, .04), smoothstep(.77, .79, t) + smoothstep(.3, .28, t));
  else dye = mix(vec3(.42, .04, .62), vec3(1., .66, .2), smoothstep(.47, .5, abs(fract(f.x * .9549 + t * 1.5) - .5) + .1));
  dye *= mix(.35, 1., smoothstep(.0, .035, rib));
  if (t > .965) dye = vec3(1., .6, .2);
  // a small lamp hangs under the paper and shines through it
  glow = life.y * (.2 + 1.1 * exp(-t * t * 2.6)) * mix(.75, 1., f.z);
  return dye;`,
};

export const cranes = (shared: Record<string, THREE.IUniform>, max: number) => new Paper(crane(), CRANE, shared, max);
export const parasols = (shared: Record<string, THREE.IUniform>, max: number) => new Paper(parasol(), PARASOL, shared, max);

type Bird = { p: THREE.Vector3; v: THREE.Vector3; seed: number; slot: number; beat: number; size: number; hue: number; grown: number };

/** Paper cranes that wander through the castle, gather round the pointer and scatter when it strikes. */
export class Flock {
  paper: Paper;
  private birds: Bird[];
  private heart = new THREE.Vector3(0, 0, -14);
  private scare = 0;
  private T = {
    to: new THREE.Vector3(),
    a: new THREE.Vector3(),
    d: new THREE.Vector3(),
    x: new THREE.Vector3(),
    y: new THREE.Vector3(),
    z: new THREE.Vector3(),
    m: new THREE.Matrix4(),
    q: new THREE.Quaternion(),
  };
  constructor(shared: Record<string, THREE.IUniform>, count: number, rnd: () => number) {
    this.paper = cranes(shared, count);
    this.birds = Array.from({ length: count }, (_, i) => ({
      p: new THREE.Vector3((rnd() - 0.5) * 16, (rnd() - 0.5) * 8, -24 - rnd() * 14),
      v: new THREE.Vector3(rnd() - 0.5, 0, 2),
      seed: rnd(),
      slot: (i / count) * Math.PI * 2,
      beat: rnd() * 6,
      size: 0.8 + rnd() * 0.45,
      hue: i % 9 === 4 ? 1 : i % 9 === 7 ? 2 : i % 9 === 2 ? 3 : 0,
      grown: 0,
    }));
  }
  /**
   * `axes` are the eye's right, up and back; `moved` is how far the eye went since the last frame;
   * `hand` is where the pointer is, if it is there, and `clear` asks for more room around it; `floorY` how high the floor lies, if there is one.
   */
  update(
    dt: number,
    time: number,
    axes: { right: THREE.Vector3; up: THREE.Vector3; back: THREE.Vector3 },
    moved: THREE.Vector3,
    hand: THREE.Vector3 | null,
    clear: boolean,
    blow: THREE.Vector3 | null,
    wide: boolean,
    floorY: number,
    light: number,
    part: number,
  ) {
    const { to, a, d, x, y, z, m, q } = this.T;
    const { right, up, back } = axes;
    // where the flock is heading: after the pointer, or along a long loop of its own
    if (hand) to.copy(hand);
    else
      to.set(0, 0, 0)
        .addScaledVector(right, wide ? 3.4 + Math.sin(time * 0.21 + 0.6) * 5.5 : Math.sin(time * 0.21 + 0.6) * 2.6)
        .addScaledVector(up, 1.2 + Math.sin(time * 0.33 + 1) * (wide ? 1.9 : 3))
        .addScaledVector(back, -14.5 - Math.sin(time * 0.17 + 2) * 4.5);
    this.heart.sub(moved).lerp(to, 1 - Math.exp(-dt * (hand ? 5 : 1.3)));
    if (blow) this.scare = 1;
    this.scare *= Math.exp(-1.5 * dt);
    const pull = (hand ? 9 : 3.2) * (1 - 0.92 * this.scare);
    const ring = hand && !clear ? (wide ? 1.9 : 1.35) : wide ? 4.6 : 3;
    const n = Math.ceil(this.birds.length * part);
    this.paper.begin();
    for (let i = 0; i < n; i++) {
      const b = this.birds[i];
      b.p.sub(moved);
      // each one keeps its own place in a ring that turns around the heart
      const k = b.slot + time * (hand ? 1.5 : 0.42) * (b.seed < 0.78 ? 1 : -0.8);
      const r = ring * (0.55 + b.seed * 0.75);
      to.copy(this.heart)
        .addScaledVector(right, Math.cos(k) * r * 1.25)
        .addScaledVector(up, Math.sin(k * 2 + b.seed * 9) * r * 0.42)
        .addScaledVector(back, Math.sin(k) * r);
      a.subVectors(to, b.p).multiplyScalar(pull).addScaledVector(b.v, -2.1);
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        d.subVectors(b.p, this.birds[j].p);
        const l = d.lengthSq();
        if (l < 1.2) a.addScaledVector(d, (1.2 - l) * 14);
      }
      if (blow) {
        // away from the line the blow came along
        d.copy(b.p).addScaledVector(blow, -b.p.dot(blow));
        const l = d.length() || 1;
        b.v.addScaledVector(d, (7 / l) * Math.exp(-l * 0.16)).addScaledVector(blow, 3.5 * b.seed).addScaledVector(up, 2 * b.seed);
      }
      const near = b.p.length();
      if (near < 4) a.addScaledVector(b.p, ((4 - near) / near) * 18);
      if (b.p.y < floorY + 1) a.y += (floorY + 1 - b.p.y) * 40;
      const strong = a.length();
      if (strong > 26) a.multiplyScalar(26 / strong);
      b.v.addScaledVector(a, dt);
      const speed = b.v.length();
      const most = hand || this.scare > 0.1 ? 10 : 5.5;
      if (speed > most) b.v.multiplyScalar(most / speed);
      b.p.addScaledVector(b.v, dt);
      // left behind on a fast scroll: another one comes out of the mist ahead
      const ahead = -b.p.dot(back);
      if (ahead < -3 || near > 60) {
        b.p.set(0, 0, 0).addScaledVector(back, -34 - b.seed * 14).addScaledVector(right, Math.cos(k) * 8).addScaledVector(up, Math.sin(k) * 5);
        b.v.copy(back).multiplyScalar(5);
        b.grown = 0;
      }
      b.grown = Math.min(1, b.grown + dt * 1.2);

      // nose along the way, leaning into the turn
      z.copy(b.v).setLength(1);
      if (Math.abs(z.y) > 0.8) z.setY(Math.sign(z.y) * 0.8).normalize();
      y.set(0, 9, 0).addScaledVector(a, 0.55);
      x.crossVectors(y, z).normalize();
      y.crossVectors(z, x);
      q.setFromRotationMatrix(m.makeBasis(x, y, z));
      const effort = THREE.MathUtils.clamp(0.25 + b.v.y * 0.22 + strong * 0.022, 0.12, 1);
      b.beat += dt * (7 + 7 * effort);
      const wings = 0.16 + Math.sin(b.beat) * (0.2 + 0.62 * effort);
      this.paper.add(b.p.x, b.p.y, b.p.z, b.size * b.grown, q, wings, (hand ? 0.42 : 0.3) * light, b.hue, 0);
    }
    this.paper.end();
  }
  dispose() {
    this.paper.dispose();
  }
}
