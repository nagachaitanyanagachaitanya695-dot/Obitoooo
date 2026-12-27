import * as THREE from "three";
import { ease } from "./life";
import { floorFragment, floorVertex } from "./shader";

const SIZE = 3.6;
const COLS = 9;
const ROWS = 9;
const FRONT = 11; // metres of floor behind the first view

/** Four boards wide, a hand thick. */
function panel() {
  const pos: number[] = [];
  const uv: number[] = [];
  const nor: number[] = [];
  const index: number[] = [];
  const quad = (p: number[][], t: number[][], n: number[]) => {
    const b = pos.length / 3;
    p.forEach((v, i) => {
      pos.push(...v);
      uv.push(t[i][0] / 2048, t[i][1] / 2048);
      nor.push(...n);
    });
    index.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  const a = SIZE / 2;
  for (let i = 0; i < 4; i++) {
    const z0 = a - i * 0.9;
    const u = i * 520;
    quad(
      [[-a, 0, z0], [a, 0, z0], [a, 0, z0 - 0.9], [-a, 0, z0 - 0.9]],
      [[u, 1534], [u + 921, 1534], [u + 921, 1304], [u, 1304]],
      [0, 1, 0],
    );
  }
  const side = (dx: number, dz: number) => {
    const ex = -dz;
    const ez = dx;
    const at = (k: number, y: number) => [dx * a - ex * a * k, y, dz * a - ez * a * k];
    quad([at(-1, -0.7), at(1, -0.7), at(1, 0), at(-1, 0)].reverse(), [[0, 1540], [921, 1540], [921, 1660], [0, 1660]], [dx, 0, dz]);
  };
  side(1, 0);
  side(-1, 0);
  side(0, 1);
  side(0, -1);
  // painted underneath, for the moment they turn over
  quad(
    [[-a, -0.7, -a], [a, -0.7, -a], [a, -0.7, a], [-a, -0.7, a]],
    [[0, 1540], [921, 1540], [921, 1660], [0, 1660]],
    [0, -1, 0],
  );
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(index);
  return g;
}

type Wave = { x: number; y: number; z: number; t: number; big: number };

/** The great hall's floor: panels that rise under the pointer and ripple when the castle is struck. */
export class Floor {
  mesh: THREE.Mesh;
  /** What the polished boards reflect, drawn small. */
  mirror = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, depthBuffer: true });
  lamps = Array.from({ length: 8 }, () => new THREE.Vector4(0, -999, 0, 0));
  blade = [new THREE.Vector3(), new THREE.Vector3()];
  bladeTone = new THREE.Vector3(0.12, 0.42, 1.3);
  private at: THREE.InstancedBufferAttribute;
  private turn: THREE.InstancedBufferAttribute;
  private lift = new Float32Array(COLS * ROWS);
  private rise = new Float32Array(COLS * ROWS);
  private hit = new THREE.Vector3();
  private touched = false;
  /** Rings that run out from where the pointer passed, in the castle's own metres. */
  private rings: { x: number; z: number; t: number }[] = [];
  /** When each board turns over. */
  private over = new Float32Array(COLS * ROWS).fill(-99);
  private next = 0;
  private turns = 0;
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();
  /** Front to back, so panels hide what is behind them. */
  constructor(shared: Record<string, THREE.IUniform>, wide: boolean) {
    const g = panel();
    const n = COLS * ROWS;
    this.at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.turn = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("iAt", this.at);
    g.setAttribute("iTurn", this.turn);
    g.instanceCount = n;
    this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        vertexShader: floorVertex,
        fragmentShader: floorFragment,
        // phones light fewer lamps and look into the mirror fewer times
        defines: wide ? { LAMPS: 8, LOOKS: 4 } : { LAMPS: 6, LOOKS: 3 },
        side: THREE.DoubleSide,
        uniforms: {
          ...shared,
          uMirror: { value: this.mirror.texture },
          uLampAt: { value: this.lamps },
          uBlade: { value: this.blade },
          uBladeTone: { value: this.bladeTone },
        },
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -9.5;
  }
  /** Boards turn over one after another, wherever no lamp stands on them and no words stand in front. */
  private play(time: number, wide: boolean) {
    const kind = this.turns++ % 3;
    const mid = (COLS - 1) / 2;
    for (let j = wide ? 5 : 6; j < ROWS - 1; j++)
      for (let i = 0; i < COLS; i++) {
        const a = Math.abs(i - mid);
        if (a === 1) continue;
        const wait = kind === 0 ? (a ? -1 : (ROWS - 2 - j) * 0.22) : kind === 1 ? (a === 2 ? (j - 5) * 0.22 : -1) : a * 0.13 + (j - 5) * 0.12;
        if (wait >= 0) this.over[j * COLS + i] = time + wait;
      }
  }
  /** `y` is how far below the eye the floor lies; `born` seconds since the castle lit up. */
  update(x: number, y: number, z: number, dt: number, time: number, born: number, hit: THREE.Vector3 | null, waves: Wave[], eye: THREE.Vector3, still: boolean, wide: boolean) {
    this.touched = !!hit;
    if (hit) {
      this.hit.copy(hit);
      const last = this.rings[this.rings.length - 1];
      if (!last || Math.hypot(hit.x + eye.x - last.x, hit.z + eye.z - last.z) > 1.6) this.rings.push({ x: hit.x + eye.x, z: hit.z + eye.z, t: time });
    }
    while (this.rings.length && (this.rings.length > 7 || time - this.rings[0].t > 1.8)) this.rings.shift();
    if (born > 3.4 && !still && time > this.next) {
      if (this.next) this.play(time, wide);
      this.next = time + 4.2;
    }
    for (let j = 0; j < ROWS; j++)
      for (let i = 0; i < COLS; i++) {
        const n = j * COLS + i;
        const seed = Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;
        const px = (i - (COLS - 1) / 2) * SIZE + x;
        const pz = FRONT - (j + 0.5) * SIZE + z;
        let up = 0.025 * Math.sin(time * 0.8 + px * 0.35 - pz * 0.5);
        let tx = 0;
        let tz = 0;
        for (const w of waves) {
          const dx = px + eye.x - w.x;
          const dz = pz + eye.z - w.z;
          const d = Math.hypot(dx, dz) + 0.01;
          const k = time - w.t - d / 17;
          if (k < 0 || k > 3) continue;
          const a = Math.exp(-k * 1.9) * w.big;
          up += Math.sin(k * 6.5) * a * 1.15;
          const lean = Math.cos(k * 6.5) * a * 0.2;
          tx -= (dz / d) * lean;
          tz += (dx / d) * lean;
        }
        for (const r of this.rings) {
          const d = Math.hypot(px + eye.x - r.x, pz + eye.z - r.z);
          const k = time - r.t - d / 11;
          if (k > 0) up += Math.sin(k * 8) * Math.exp(-k * 3.4 - d * 0.16) * 0.34;
        }
        const o = (time - this.over[n]) / 1.25;
        if (o > 0 && o < 1) {
          tx += ease(o) * Math.PI * 2;
          up += Math.sin(o * Math.PI) * 2.05;
        }
        let raise = 0;
        if (hit) {
          const d = Math.hypot(px - hit.x, pz - hit.z);
          raise = Math.exp((-d * d) / 9) * 0.62;
        }
        this.lift[n] += (raise - this.lift[n]) * Math.min(1, dt * 7);
        // on arrival the panels fly up out of the drop and lock together
        const k = Math.min(1, Math.max(0, (born - 0.15 - j * 0.12 - seed * 0.35) / 0.95));
        const fly = 1 - (1 - Math.pow(1 - k, 3) + Math.sin(k * Math.PI) * 0.06);
        up += this.lift[n] - fly * (14 + seed * 10);
        this.rise[n] = up;
        this.at.setXYZW(n, px, y + up, pz, seed);
        this.e.set(tx + fly * (seed - 0.5) * 3, 0, tz + fly * (seed - 0.3) * 2.4);
        this.q.setFromEuler(this.e);
        this.turn.setXYZW(n, this.q.x, this.q.y, this.q.z, this.q.w);
      }
    this.at.needsUpdate = this.turn.needsUpdate = true;
  }
  /** How far a panel stands above its place, for whatever rests on it. `x`, `z` as seen from the eye. */
  height(x: number, z: number, fromX: number, fromZ: number) {
    const i = Math.round((x - fromX) / SIZE + (COLS - 1) / 2);
    const j = Math.round((FRONT - (z - fromZ)) / SIZE - 0.5);
    return i < 0 || j < 0 || i >= COLS || j >= ROWS ? 0 : this.rise[j * COLS + i];
  }
  /** How close the pointer is to a spot on the floor, 0 to 1. */
  near(x: number, z: number) {
    return this.touched ? Math.exp(-((x - this.hit.x) ** 2 + (z - this.hit.z) ** 2) / 7) : 0;
  }
  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mirror.dispose();
  }
}
