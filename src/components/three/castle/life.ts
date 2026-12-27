import * as THREE from "three";
import { CELL, NY, NZ, PY, PZ, type Unit } from "./plan";

const { clamp } = THREE.MathUtils;
const mod = (a: number, n: number) => ((a % n) + n) % n;

export const ease = (t: number) => {
  const x = clamp(t, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
};

/** Heavy machinery: it gathers speed, glides, stops short, and knocks once as it locks. */
export const lock = (t: number) => {
  if (t <= 0) return 0;
  if (t >= 1) return 1 + Math.sin((t - 1) * 26) * Math.exp((1 - t) * 9) * 0.014;
  const v = 1 / 0.8;
  return t < 0.28 ? (v * t * t) / 0.56 : t < 0.88 ? v * (t - 0.14) : 1 - (v * (1 - t) * (1 - t)) / 0.24;
};

/** One room leaves its wall, may turn, and goes back. Struck in mid-air it is thrown `away` first. */
export type Move = { unit: Unit; t: number; quarters: number; out: number; flare: number; away?: THREE.Vector3 };
/** A slab of the wall slides past its neighbours and locks one storey, or one room, further on. */
type Slab = { units: Unit[]; axis: "y" | "z"; by: number; t: number; time: number; done: boolean };

export const MOVE = 3.4;

/**
 * What the castle does when nobody touches it. Whole slabs of its walls slide past each other, runs
 * of rooms roll out like piano keys, hanging rooms travel, and now and then a blow from deep inside
 * sets everything going at once.
 */
export class Life {
  moves: Move[] = [];
  private slabs: Slab[] = [];
  private next = { slab: 0, run: 0, beat: 0 };
  private turn = 0;

  private hanging: Unit[];

  /** `units` repeat for ever, `opening` hangs only in the first view. */
  constructor(
    private units: Unit[],
    opening: Unit[],
    private wide: boolean,
  ) {
    this.hanging = [...units.filter((u) => u.role === "float"), ...opening];
  }

  private busy(u: Unit) {
    return this.slabs.some((s) => s.units.includes(u));
  }
  private wall(side: number) {
    return this.units.filter((u) => u.cell?.side === side);
  }

  /** Columns slide up or down. A great room spans two, so those two go together. */
  private column(side: number, i: number, time: number, by: number) {
    const all = this.wall(side);
    const set = new Set([mod(i, NZ)]);
    if (Math.random() < 0.6) set.add(mod(i + 1, NZ));
    for (let again = true; again; ) {
      again = false;
      for (const u of all) {
        const { i: a, w } = u.cell!;
        if (w < 2) continue;
        const b = (a + 1) % NZ;
        if (set.has(a) === set.has(b)) continue;
        set.add(a).add(b);
        again = true;
      }
    }
    if (set.size > 4) return false;
    const units = all.filter((u) => set.has(u.cell!.i));
    if (units.some((u) => this.busy(u))) return false;
    this.slabs.push({ units, axis: "y", by: by * CELL, t: time, time: 1.9 + 1.5 * Math.abs(by), done: false });
    return true;
  }

  /** A storey slides along like a train, if no roof would run into the storey next to it. */
  private storey(side: number, j: number, time: number, by: number) {
    const all = this.wall(side);
    const row = all.filter((u) => u.cell!.j === mod(j, NY));
    if (row.some((u) => this.busy(u))) return false;
    const depth = (jj: number, ii: number) => {
      for (const u of all) {
        const c = u.cell!;
        if (c.j === mod(jj, NY) && (c.i === mod(ii, NZ) || (c.w > 1 && (c.i + 1) % NZ === mod(ii, NZ)))) return c.d;
      }
      return 0;
    };
    for (const u of all) {
      const c = u.cell!;
      if (!c.roof) continue;
      if (c.j === mod(j, NY) && depth(c.j + c.roof, c.i + by) > c.d - 5.3) return false; // ours, under another room
      if (mod(c.j + c.roof, NY) === mod(j, NY) && depth(j, c.i - by) > c.d - 5.3) return false; // theirs, in our way
    }
    // the rooms run towards smaller z as i grows
    this.slabs.push({ units: row, axis: "z", by: -by * CELL, t: time, time: 3, done: false });
    return true;
  }

  /** Rooms side by side, or one above the other, roll out one after another. */
  private run(from: Unit, time: number) {
    const c = from.cell!;
    const all = this.wall(c.side);
    const along = Math.random() < 0.72;
    const way = Math.random() < 0.5 ? 1 : -1;
    const n = 4 + Math.floor(Math.random() * 4);
    const out = 2.6 + Math.random() * 1.6;
    const turns = Math.random() < 0.6 ? 1 : 0;
    const taken = new Set(this.moves.map((m) => m.unit));
    let k = 0;
    for (let s = 0; s < n; s++) {
      const i = mod(c.i + (along ? s * way : 0), NZ);
      const j = mod(c.j + (along ? 0 : s * way), NY);
      const u = all.find((o) => o.cell!.j === j && (o.cell!.i === i || (o.cell!.w > 1 && (o.cell!.i + 1) % NZ === i)));
      if (!u || taken.has(u)) continue;
      taken.add(u);
      this.moves.push({ unit: u, t: time + k++ * 0.14, quarters: u.role === "turn" ? turns : 0, out, flare: 0.7 });
    }
  }

  /** `strike` sends a blow through the castle; `pick` hands out a wall room that is in sight. */
  update(time: number, dt: number, travel: number, eye: number, pace: number, pick: () => Unit | null, strike: () => void) {
    // hanging rooms travel, lock, turn and come back, each in its own time
    for (const u of this.hanging) {
      const r = u.ride;
      if (!r) continue;
      r.age += dt * pace;
      const n = Math.floor(r.age / r.every);
      const k = r.age - n * r.every;
      const from = r.stops[n % r.stops.length];
      const to = r.stops[(n + 1) % r.stops.length];
      const way = r.every * 0.56;
      u.off.lerpVectors(from, to, lock(k / way));
      u.spin = r.level ? 0 : n + lock((k - way - 0.1) / (r.every * 0.36));
    }

    for (let i = this.slabs.length - 1; i >= 0; i--) {
      const s = this.slabs[i];
      const k = (time - s.t) / s.time;
      if (k >= 1 && !s.done) {
        s.done = true;
        for (const u of s.units) {
          u.flare = 0.5;
          const c = u.cell!;
          if (s.axis === "y") {
            u.at.y = mod(u.at.y + s.by, PY);
            c.j = mod(c.j + Math.round(s.by / CELL), NY);
          } else {
            u.at.z = -mod(-u.at.z - s.by, PZ);
            c.i = mod(c.i - Math.round(s.by / CELL), NZ);
          }
        }
      }
      const by = s.by * (lock(k) - (s.done ? 1 : 0));
      for (const u of s.units) u.off[s.axis] = by;
      if (time - s.t < s.time + 0.5) continue;
      for (const u of s.units) u.off[s.axis] = 0;
      this.slabs.splice(i, 1);
    }
    for (const u of this.units) u.flare *= Math.exp(-2.2 * dt);
    for (let i = this.moves.length - 1; i >= 0; i--) {
      const m = this.moves[i];
      if (time - m.t < MOVE) continue;
      m.unit.quarters += m.quarters;
      this.moves.splice(i, 1);
    }

    if (pace <= 0) return;
    const wait = 1 / pace;
    // the walls never rest: one slab after another, now left, now right
    if (time > this.next.slab) {
      this.next.slab = time + (this.wide ? 0.55 : 0.8) * wait;
      if (this.slabs.length < (this.wide ? 6 : 4)) {
        // the first ones that can move, a little ahead of us and not far above or below
        for (let k = 0, done = false; k < 6 && !done; k++) {
          const side = ++this.turn % 2 ? 1 : -1;
          const way = Math.random() < 0.5 ? 1 : -1;
          const ahead = 15 + Math.random() * (this.wide ? 46 : 36);
          done =
            Math.random() < 0.6
              ? this.column(side, Math.floor((travel + ahead) / CELL), time, way * (Math.random() < 0.25 ? 2 : 1))
              : this.storey(side, Math.floor((eye + (Math.random() - 0.35) * 44) / CELL), time, way);
        }
      }
    }
    if (time > this.next.run) {
      this.next.run = time + (1.5 + Math.random() * 0.8) * wait;
      const u = pick();
      if (u) this.run(u, time);
    }
    if (time > this.next.beat) {
      if (this.next.beat) strike();
      this.next.beat = time + (7.5 + Math.random() * 2) * wait;
    }
  }
}
