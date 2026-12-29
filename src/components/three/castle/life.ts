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
 * of rooms roll out like piano keys, paper doors slam open in waves, hanging rooms travel, and every
 * few seconds the sword strikes and sets everything going at once.
 */
export class Life {
  moves: Move[] = [];
  private slabs: Slab[] = [];
  private doors: { unit: Unit; t: number; to: number }[] = [];
  private next = { slab: 0, run: 0, beat: 0, door: 0 };
  private turn = 0;

  private hanging: Unit[];

  /**
   * The castle has moods: walls that rise against each other, storeys that run like trains, a wave that rolls
   * through the rooms, a spiral, a storm of doors, rings that come from afar. None lasts long or comes twice in a row.
   */
  private mood = 0;
  private since = -99;
  private coming: number[] = [];
  private feel(time: number) {
    if (time - this.since < 9.5) return;
    this.since = time;
    if (!this.coming.length) {
      this.coming = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - 0.5);
      if (this.coming[0] === this.mood) this.coming.push(this.coming.shift()!);
    }
    this.mood = this.coming.shift()!;
  }
  /** How far the mood pushes a wall room out of its wall. */
  roll(u: Unit, y: number, z: number, time: number) {
    const k = time - this.since;
    if (this.mood < 2 || this.mood === 4 || k > 9.5) return 0;
    const side = (u.cell?.side ?? 1) > 0 ? 1 : 0;
    const at = this.mood === 2 ? z * 0.21 + side * Math.PI + time * 2.3 : this.mood === 3 ? z * 0.12 + y * 0.26 * (side ? 1 : -1) + time * 2 : Math.hypot(y * 0.24, z * 0.17) + time * 2.6;
    const up = Math.max(0, Math.sin(at));
    return up * up * 3.4 * ease(k / 1.8) * (1 - ease((k - 7.6) / 1.8));
  }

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
    this.slabs.push({ units, axis: "y", by: by * CELL, t: time, time: 1.35 + 0.72 * Math.abs(by), done: false });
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
      for (let step = Math.sign(by), at = step; Math.abs(at) <= Math.abs(by); at += step) {
        if (c.j === mod(j, NY) && depth(c.j + c.roof, c.i + at) > c.d - 5.3) return false; // ours, under another room
        if (mod(c.j + c.roof, NY) === mod(j, NY) && depth(j, c.i - at) > c.d - 5.3) return false; // theirs, in our way
      }
    }
    // the rooms run towards smaller z as i grows
    this.slabs.push({ units: row, axis: "z", by: -by * CELL, t: time, time: 1.7 + 0.8 * Math.abs(by), done: false });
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
      this.moves.push({ unit: u, t: time + k++ * 0.1, quarters: u.role === "turn" ? turns : 0, out, flare: 0.7 });
    }
  }

  /** Paper doors slam open, or shut, one after another along a storey, up a column or across both. */
  private cascade(from: Unit, time: number) {
    const c = from.cell!;
    const all = this.wall(c.side);
    const kind = Math.random();
    const di = kind < 0.55 ? 1 : kind < 0.8 ? 0 : 1;
    const dj = kind < 0.55 ? 0 : 1;
    const way = Math.random() < 0.5 ? 1 : -1;
    const up = Math.random() < 0.5 ? 1 : -1;
    const to = Math.random() < 0.68 ? 1 : 0;
    const rows = kind < 0.55 ? 2 : 1;
    for (let s = 0; s < 10; s++)
      for (let r = 0; r < rows; r++) {
        const i = mod(c.i + s * way * di, NZ);
        const j = mod(c.j + s * up * dj + r, NY);
        const u = all.find((o) => o.cell!.j === j && (o.cell!.i === i || (o.cell!.w > 1 && (o.cell!.i + 1) % NZ === i)));
        if (u) this.doors.push({ unit: u, t: time + s * 0.085 + r * 0.04, to });
      }
  }

  /** `beat` is called now and then, for the sword to strike by itself; `pick` hands out a wall room that is in sight. */
  update(time: number, dt: number, travel: number, eye: number, pace: number, pick: () => Unit | null, beat: () => void) {
    // hanging rooms travel, lock, turn and come back, each in its own time
    for (const u of this.hanging) {
      const r = u.ride;
      if (!r) continue;
      r.age += dt * pace;
      const n = Math.floor(r.age / r.every);
      const k = r.age - n * r.every;
      const from = r.stops[n % r.stops.length];
      const to = r.stops[(n + 1) % r.stops.length];
      const way = r.every * 0.62;
      u.off.lerpVectors(from, to, lock(k / way));
      u.spin = r.level ? 0 : n + lock((k - way - 0.05) / (r.every * 0.33));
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
    for (let i = this.doors.length - 1; i >= 0; i--) {
      const { unit, t, to } = this.doors[i];
      if (time < t) continue;
      if (to && unit.doorTo < 0.5) unit.flare = Math.max(unit.flare, 0.8); // the light falls out of the room
      unit.doorTo = to;
      this.doors.splice(i, 1);
    }
    const slam = 1 - Math.exp(-13 * dt);
    for (const u of this.units) {
      u.flare *= Math.exp(-2.2 * dt);
      u.door += (u.doorTo - u.door) * slam;
    }
    for (let i = this.moves.length - 1; i >= 0; i--) {
      const m = this.moves[i];
      if (time - m.t < MOVE) continue;
      m.unit.quarters += m.quarters;
      this.moves.splice(i, 1);
    }

    if (pace <= 0) return;
    this.feel(time);
    const { mood } = this;
    const wait = 1 / pace;
    // the walls never rest: slab after slab, now left, now right, some of them far
    if (time > this.next.slab) {
      this.next.slab = time + (mood === 1 ? 0.2 : mood === 0 ? (this.wide ? 0.24 : 0.3) : 0.95) * wait;
      if (this.slabs.length < (this.wide ? 10 : 7)) {
        // the first ones that can move, a little ahead of us and not far above or below
        for (let k = 0, done = false; k < 6 && !done; k++) {
          const side = ++this.turn % 2 ? 1 : -1;
          const way = mood === 0 ? side : Math.random() < 0.5 ? 1 : -1; // one wall rises, the other sinks
          const ahead = (this.wide ? 10 : 8) + Math.random() * (this.wide ? 52 : 40);
          const far = Math.random();
          done =
            // for a while a wall moves up and down, then its storeys run past each other like trains
            mood === 0 || (mood !== 1 && Math.random() < 0.6)
              ? this.column(side, Math.floor((travel + ahead) / CELL), time, way * (far < 0.3 ? 1 : far < 0.68 ? 2 : far < 0.9 ? 3 : 4))
              : this.storey(side, Math.floor((eye + (Math.random() - 0.4) * 44) / CELL), time, way * (far < 0.6 ? 1 : 2));
        }
      }
    }
    if (time > this.next.run) {
      this.next.run = time + (0.8 + Math.random() * 0.6) * (mood === 4 ? 0.5 : mood > 1 ? 1.8 : 1) * wait;
      const u = pick();
      if (u) this.run(u, time);
    }
    if (time > this.next.door) {
      this.next.door = time + (0.45 + Math.random() * 0.4) * (mood === 4 ? 0.3 : 1) * wait;
      const u = pick();
      if (u) this.cascade(u, time);
    }
    if (time > this.next.beat) {
      if (this.next.beat) beat();
      this.next.beat = time + (3.4 + Math.random() * 1.6) * wait;
    }
  }
}
