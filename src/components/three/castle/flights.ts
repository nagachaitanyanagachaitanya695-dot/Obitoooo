import * as THREE from "three";
import { ease } from "./life";

type Axes = { right: THREE.Vector3; up: THREE.Vector3; back: THREE.Vector3 };
type Stop = [aside: number, up: number, ahead: number];
/** A whole room on its way through the castle. `at` and `turn` are where it is now. */
export type Flight = {
  kind: number;
  size: number;
  r: number;
  hue: number;
  seed: number;
  t: number;
  time: number;
  path: THREE.Vector3[];
  /** Its own up and front at the start, what it turns around, and how far. */
  up: THREE.Vector3;
  front: THREE.Vector3;
  axis: THREE.Vector3;
  turns: number;
  at: THREE.Vector3;
  turn: THREE.Quaternion;
};

// Ways through the view. Aside and up are parts of half the picture (more than 1 is outside), ahead in metres.
const OVER_FLOOR: Stop[][] = [
  [[0.35, -1.5, 33], [-0.1, -0.25, 31], [-0.35, 0.35, 28], [-0.8, 1.7, 30]], // up out of the drop
  [[-0.5, -1.4, 40], [-0.45, 0, 34], [0.1, 0.55, 27], [0.9, 1.8, 24]],
  [[-2.1, 0.5, 27], [-0.7, 0.42, 25], [0.3, 0.3, 26], [1.9, 0.62, 30]], // across
  [[2, 0.72, 30], [0.5, 0.5, 27], [-0.5, 0.42, 25], [-2.1, 0.7, 26]],
  [[0.7, 1.9, 20], [0.25, 0.75, 25], [-0.15, 0.1, 34], [-0.35, -0.9, 50]], // down into it
  [[-0.7, 1.9, 22], [-0.4, 0.8, 26], [0.05, 0.12, 36], [0.2, -0.8, 52]],
];
const OPEN: Stop[][] = [
  ...OVER_FLOOR,
  [[-0.9, -2, 15], [-0.55, -0.35, 18], [-0.45, 0.5, 22], [-0.7, 1.9, 25]],
  [[0.9, 2, 15], [0.55, 0.4, 18], [0.4, -0.5, 22], [0.6, -1.9, 26]],
  [[1.9, -0.6, 17], [0.5, -0.45, 20], [-0.5, -0.3, 21], [-1.9, -0.5, 18]],
];

/** Rooms, stairs and pavilions that fly through the middle of the castle, lamps lit and doors open. */
export class Flights {
  list: Flight[] = [];
  private next = 0;
  private last = -1;
  private bag: string[] = [];
  private T = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3() };
  constructor(
    private kinds: { name: string; r: number; mid: [number, number, number] }[],
    private wide: boolean,
  ) {}

  /** `half` is how much of the picture's half width and height one metre ahead holds. */
  update(time: number, pace: number, eye: THREE.Vector3, axes: Axes, half: { x: number; y: number }, floor: boolean) {
    for (let i = this.list.length - 1; i >= 0; i--) if (time - this.list[i].t > this.list[i].time) this.list.splice(i, 1);
    if (pace > 0 && time > this.next && this.list.length < (this.wide ? 5 : 4)) {
      this.next = time + (this.wide ? 0.9 : 1.15) + Math.random() * 0.8;
      this.launch(time, eye, axes, half, floor);
    }
    const { m, q, a, b, c } = this.T;
    for (const f of this.list) {
      const k = (time - f.t) / f.time;
      // through its four stops, slowing a little in the middle of the picture
      const u = THREE.MathUtils.clamp(k + Math.sin(k * Math.PI * 2) * 0.055, 0, 1) * 3;
      const n = Math.min(Math.floor(u), 2);
      const s = u - n;
      const [p0, p1, p2, p3] = [f.path[Math.max(n - 1, 0)], f.path[n], f.path[n + 1], f.path[Math.min(n + 2, 3)]];
      const s2 = s * s;
      const s3 = s2 * s;
      f.at
        .set(0, 0, 0)
        .addScaledVector(p0, -0.5 * s3 + s2 - 0.5 * s)
        .addScaledVector(p1, 1.5 * s3 - 2.5 * s2 + 1)
        .addScaledVector(p2, -1.5 * s3 + 2 * s2 + 0.5 * s)
        .addScaledVector(p3, 0.5 * s3 - 0.5 * s2);
      a.copy(f.up);
      b.crossVectors(a, f.front).normalize();
      c.crossVectors(b, a);
      f.turn.setFromRotationMatrix(m.makeBasis(b, a, c)).premultiply(q.setFromAxisAngle(f.axis, f.turns * (0.35 * k + 0.65 * ease((k - 0.2) / 0.6))));
    }
  }

  private launch(time: number, eye: THREE.Vector3, { right, up, back }: Axes, half: { x: number; y: number }, floor: boolean) {
    const ways = floor ? OVER_FLOOR : OPEN;
    let way = Math.floor(Math.random() * ways.length);
    if (way === this.last) way = (way + 1) % ways.length;
    this.last = way;
    if (!this.bag.length) this.bag = ["court", "room", "pavilion", "corridor", "court", "hall", "flight", "steps"].sort(() => Math.random() - 0.5);
    const name = this.bag.pop()!;
    const kind = this.kinds.findIndex((k) => k.name === name);
    const v = () => new THREE.Vector3();
    const path = ways[way].map(([x, y, z]) =>
      eye
        .clone()
        .addScaledVector(right, x * half.x * z + (this.wide ? 0 : Math.sign(x) * 1.5))
        .addScaledVector(up, y * half.y * z)
        .addScaledVector(back, -z),
    );
    const flip = Math.random() < 0.5 ? 1 : -1;
    const lean = (Math.random() - 0.5) * 0.9;
    const tilt = (Math.random() - 0.5) * 0.7;
    // the lit side looks at us, more or less
    const f = v().copy(back).addScaledVector(right, lean).addScaledVector(up, tilt).normalize();
    const u = v().copy(up).applyAxisAngle(f, Math.random() * 6.28);
    let own: Pick<Flight, "up" | "front" | "axis" | "turns">;
    if (name === "court") own = { up: f, front: u, axis: f, turns: flip * 2.4 };
    else if (name === "pavilion") {
      const top = v().copy(up).addScaledVector(right, lean).addScaledVector(back, 0.35 + tilt * 0.4).normalize();
      own = { up: top, front: f, axis: top, turns: flip * 2.1 };
    } else if (name === "corridor") {
      const along = v().subVectors(path[2], path[1]).normalize();
      own = { up: v().crossVectors(f, along).normalize(), front: f, axis: along, turns: flip * 1.5 };
    } else own = { up: u, front: f, axis: f, turns: flip * (name === "flight" ? 3.4 : 2.2) };
    const size = ({ court: 1.35, pavilion: 0.95, corridor: 1.1, flight: 1.7 }[name] ?? 1.45) * (this.wide ? 1.1 : 0.9) * (0.9 + Math.random() * 0.25);
    const long = path[0].distanceTo(path[1]) + path[1].distanceTo(path[2]) + path[2].distanceTo(path[3]);
    this.list.push({
      kind,
      size,
      r: this.kinds[kind].r * size,
      hue: name === "pavilion" || Math.random() < 0.72 ? 0 : Math.random() < 0.6 ? 1 : 2,
      seed: Math.random(),
      t: time,
      time: THREE.MathUtils.clamp(long / 9.5, 4.2, 8.5),
      path,
      ...own,
      at: path[0].clone(),
      turn: new THREE.Quaternion(),
    });
  }
}
