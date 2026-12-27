import * as THREE from "three";

/** The castle repeats every PZ metres in depth and PY in height. */
export const CELL = 7.2;
export const NZ = 12;
export const NY = 8;
export const PZ = NZ * CELL;
export const PY = NY * CELL;

export type Part = { kind: number; at: THREE.Vector3; turn: THREE.Quaternion; r: number; size: number };
export type Unit = {
  at: THREE.Vector3;
  /** Which way it slides and what it turns around. */
  out: THREE.Vector3;
  parts: Part[];
  r: number;
  seed: number;
  /** turn: free to spin in its place; slide: only in and out; fixed; float: hangs in the open. */
  role: "turn" | "slide" | "fixed" | "float";
  quarters: number;
  hue: number;
  dark: number;
  /** Its place in a wall: column, storey, how many columns wide, how far it stands out, where its roof reaches. */
  cell?: { side: number; i: number; j: number; w: number; d: number; roof: number };
  /** The places a hanging piece travels to by itself, one after another, the seconds between them, and if it never turns. */
  ride?: { stops: THREE.Vector3[]; every: number; age: number; level?: boolean };
  /** How far it is from its place right now, its own turning, and an extra glow. */
  off: THREE.Vector3;
  spin: number;
  flare: number;
  /** Its paper doors: how far they stand open, and where they are sliding to. */
  door: number;
  doorTo: number;
  /** Placed by hand, on a route worked out so that it meets nothing: blows don't turn it. */
  own?: boolean;
};

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const X = V(1, 0, 0);

/** Rooms with one lit side spin like a wheel, so that side never turns away; the rest spin like a top. */
const axis = (kind: string, up: THREE.Vector3, front: THREE.Vector3) => (["room", "hall", "lattice", "steps"].includes(kind) ? front : up).clone().normalize();

export function facing(up: THREE.Vector3, front: THREE.Vector3) {
  const u = up.clone().normalize();
  const r = u.clone().cross(front).normalize();
  const f = r.clone().cross(u);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(r, u, f));
}

export function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The part of both walls that the first view shows, chosen by hand: column, storey, how many wide and
// high, which way is down, how far it stands out, lamp colour, great rooms. The rest is left to chance.
type District = [i: number, j: number, w: number, h: number, g: string, d: number, hue: number, big?: 1];
const LEFT: District[] = [
  [0, 3, 7, 1, "up", 5.4, 0],
  [0, 4, 3, 1, "up", 0, 0],
  [3, 4, 4, 2, "up", 0, 0, 1],
  [7, 3, 2, 2, "court", 2.7, 0],
  [9, 3, 3, 3, "up", 0, 0, 1],
  [7, 5, 2, 1, "up", 2.7, 1],
  [0, 5, 3, 2, "down", 2.7, 0],
  [3, 6, 4, 2, "down", 2.7, 1, 1],
  [3, 1, 4, 2, "up", 2.7, 0],
];
const RIGHT: District[] = [
  [1, 2, 2, 2, "up", 5.4, 0],
  [0, 3, 1, 2, "court", 5.4, 0],
  [3, 3, 1, 1, "up", 5.4, 0],
  [4, 3, 3, 1, "right", 2.7, 2],
  [7, 3, 2, 1, "up", 0, 0, 1],
  [1, 4, 3, 2, "up", 0, 0],
  [4, 4, 1, 1, "court", 0, 1],
  [5, 4, 4, 2, "up", 0, 1, 1],
  [0, 5, 1, 2, "up", 2.7, 0],
  [4, 5, 1, 2, "up", 2.7, 0],
  [2, 6, 2, 2, "down", 2.7, 1, 1],
  [5, 6, 4, 2, "up", 2.7, 0, 1],
];

/**
 * Lets every hanging piece travel by itself: the longest way up, down, along or across on which it
 * never comes closer to another one than the two of them need. `hall` is the space kept for the floor.
 */
function travels(list: Unit[], R: number, rnd: () => number, hall: (y: number, z: number) => boolean) {
  const long = (u: Unit) => u.r > 11; // from wall to wall
  const gap = (u: Unit, a: THREE.Vector3, v: Unit, b: THREE.Vector3) => {
    const y = Math.abs(a.y - b.y) % PY;
    const z = Math.abs(a.z - b.z) % PZ;
    return Math.hypot(long(u) || long(v) ? 0 : a.x - b.x, Math.min(y, PY - y), Math.min(z, PZ - z));
  };
  const size = (u: Unit) => (long(u) ? 3.2 : u.r * 0.6);
  const p = V(0, 0, 0);
  const o = V(0, 0, 0);
  for (const u of list) {
    const ways = long(u) ? [V(0, 1, 0), V(0, -1, 0)] : [V(0, 1, 0), V(0, -1, 0), V(1, 0, 0), V(-1, 0, 0), V(0, 0, 1), V(0, 0, -1)].sort(() => rnd() - 0.5);
    let far = 0;
    let to = ways[0];
    for (const way of ways)
      for (const f of long(u) ? [7.2, 5, 3.6] : [11, 8.5, 6.5, 5, 3.6]) {
        if (f <= far) break;
        let free = true;
        for (let s = 1; s <= 5 && free; s++) {
          p.copy(u.at).addScaledVector(way, (f * s) / 5);
          if (hall(p.y, p.z) !== hall(u.at.y, u.at.z) || (way.x && Math.abs(p.x) + u.r * 0.6 > R - 2)) free = false;
          for (const v of list)
            for (let w = 0; w <= (v.ride ? 1 : 0) && free && v !== u; w += 0.5) {
              o.copy(v.at);
              if (v.ride) o.addScaledVector(v.ride.stops[1], w);
              if (gap(u, p, v, o) < Math.min(size(u) + size(v), gap(u, u.at, v, o)) - 0.01) free = false;
            }
        }
        if (!free) continue;
        far = f;
        to = way;
        break;
      }
    const every = 3.2 + far * 0.2 + rnd() * 1.6;
    u.ride = { stops: [V(0, 0, 0), to.clone().multiplyScalar(far)], every, age: rnd() * every * 2 };
  }
}

/**
 * Two endless walls of rooms with a bottomless drop between them. Rooms come in districts, and
 * every district has its own idea of which way is down.
 */
export function plan(kinds: { name: string; r: number; mid: [number, number, number] }[], R: number, hall: (y: number, z: number) => boolean, seed = 6) {
  const rnd = random(seed);
  const wide = R > 11;
  const pick = <T>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];
  const id = (name: string) => kinds.findIndex((k) => k.name === name);
  const units: Unit[] = [];
  const hue = () => {
    const h = rnd();
    return h < 0.54 ? 0 : h < 0.7 ? 1 : 2; // gold, red lanterns, moonlit paper
  };
  const add = (
    role: Unit["role"],
    at: THREE.Vector3,
    out: THREE.Vector3,
    parts: [string, THREE.Vector3, THREE.Quaternion][],
    colour = hue(),
    size = 1,
  ) => {
    const list = parts.map(([name, p, turn]) => {
      const k = id(name);
      return { kind: k, at: p, turn, r: (kinds[k].r + V(...kinds[k].mid).length()) * size, size };
    });
    units.push({
      at,
      out,
      parts: list,
      r: Math.max(...list.map((p) => p.at.length() + p.r)),
      seed: rnd(),
      role,
      quarters: 0,
      hue: colour,
      dark: rnd() < 0.13 ? 1 : 0,
      off: V(0, 0, 0),
      spin: 0,
      flare: 0,
      door: 0,
      doorTo: 0,
    });
    const u = units[units.length - 1];
    u.door = u.doorTo = (u.seed * 77.7) % 1 < 0.5 ? 1 : 0;
    return u;
  };

  for (const side of [-1, 1]) {
    const inn = V(-side, 0, 0);
    const place = (i: number, j: number, w: number, d: number, roof = 0) => ({ side, i: i % NZ, j: j % NY, w, d, roof });
    const own: number[][] = Array.from({ length: NY }, () => Array(NZ).fill(-1));
    const parts: { g: string; d: number; i: number; j: number; w: number; h: number; hue: number; big: boolean }[] = [];
    let bag: string[] = [];
    for (const [i, j, w, h, g, d, hue, big] of side < 0 ? LEFT : RIGHT) {
      parts.push({ g, d: wide ? d : d / 2, i, j, w, h, hue, big: !!big });
      for (let a = 0; a < h; a++) for (let b = 0; b < w; b++) own[j + a][i + b] = parts.length - 1;
    }
    for (let j = 0; j < NY; j++)
      for (let i = 0; i < NZ; i++) {
        if (own[j][i] >= 0) continue;
        const w = pick([1, 2, 2, 3, 3, 4]);
        const h = pick([1, 1, 2, 2, 3]);
        let w0 = 1;
        while (w0 < w && i + w0 < NZ && own[j][i + w0] < 0) w0++;
        let h0 = 1;
        while (h0 < h && j + h0 < NY && own[j + h0].slice(i, i + w0).every((o) => o < 0)) h0++;
        if (!bag.length)
          bag = [...Array(8).fill("up"), ..."down down left left left right right right".split(" "), ...Array(6).fill("court")].sort(() => rnd() - 0.5);
        let g = bag.pop()!;
        if ((g !== "up" && w0 * h0 > 6) || (g === "court" && w0 * h0 > 4)) g = "up";
        const big = (g === "up" || g === "down") && w0 > 1 && rnd() < 0.42;
        parts.push({ g, d: pick(big ? [0, 2.7] : [0, 0, 2.7, 2.7, 5.4]) * (wide ? 1 : 0.5), i, j, w: w0, h: h0, hue: hue(), big });
        for (let a = 0; a < h0; a++) for (let b = 0; b < w0; b++) own[j + a][i + b] = parts.length - 1;
      }
    for (const q of parts) {
      const rows = new Map<number, string>();
      for (let a = 0; a < q.h; a++)
        for (let b = 0; b < q.w; b++) {
          const z = -(q.i + b + 0.5) * CELL;
          const y = (q.j + a + 0.5) * CELL;
          const x = side * (R - q.d);
          if (q.g === "court") {
            const f = pick([V(0, 1, 0), V(0, -1, 0), V(0, 0, 1), V(0, 0, -1)]);
            add("turn", V(x + side * 2.2, y, z), inn, [["court", V(0, 0, 0), facing(inn, f)]], 0).cell = place(q.i + b, q.j + a, 1, q.d);
            continue;
          }
          const up = { up: V(0, 1, 0), down: V(0, -1, 0), left: V(0, 0, 1), right: V(0, 0, -1) }[q.g]!;
          const turn = facing(up, inn);
          if (q.big && (b % 2 || b + 1 < q.w)) {
            // a great room, twice the size, where two would stand
            if (b % 2) continue;
            const k = rnd();
            const name = k < 0.5 ? "room" : k < 0.8 ? "hall" : "steps";
            const great = add("slide", V(x + side * 5.4, y, z - CELL / 2), inn, [[name, up.clone().multiplyScalar(-3.6), turn]], q.hue === 2 ? 0 : q.hue, 2);
            great.dark = 0;
            great.cell = place(q.i + b, q.j + a, 2, q.d);
            continue;
          }
          const stack: [string, THREE.Vector3, THREE.Quaternion][] = [];
          for (let t = 0; t < 2; t++) {
            const key = (q.g === "up" || q.g === "down" ? a : b) * 2 + t;
            if (!rows.has(key) || rnd() < 0.22) {
              const k = rnd();
              rows.set(key, k < 0.44 ? "room" : k < 0.68 ? "hall" : k < 0.9 ? "lattice" : "steps");
            }
            stack.push([rows.get(key)!, up.clone().multiplyScalar(-3.6 + 3.6 * t), turn]);
          }
          let role: Unit["role"] = "turn";
          let roof = 0;
          // a roof where the storey above stands far enough back
          const s = q.g === "up" ? 1 : -1;
          const top = s > 0 ? a === q.h - 1 : a === 0;
          if ((q.g === "up" || q.g === "down") && top) {
            const above = parts[own[(q.j + (s > 0 ? q.h : -1) + NY) % NY][q.i + b]];
            if (above.d <= q.d - 5.3) {
              stack.push(["eaves", V(0, s * 3.6, 0), turn]);
              role = "slide";
              roof = s;
            }
          }
          const u = add(role, V(x + side * 2.7, y, z), inn, stack, rnd() < 0.75 ? q.hue : hue());
          u.cell = place(q.i + b, q.j + a, 1, q.d, roof);
          if (q.h * q.w > 4) u.dark *= 0.5;
        }
    }
  }

  // ---- what spans and hangs in the open, each piece with its own idea of down
  const Y = V(0, 1, 0);
  const Z = V(0, 0, 1);
  const s = R / 14.4;
  const ups = [Y, Y, V(0, -1, 0), V(1, 0, 0), V(-1, 0, 0), Z, Z];
  const cross = (kind: string, y: number, z: number, lean: number) => {
    // from wall to wall, never quite level
    const up = V(Math.sin(lean), Math.cos(lean), 0);
    const along = V(Math.cos(lean), -Math.sin(lean), 0);
    const q = facing(up, Z);
    const row = (wide ? [-7.2, 7.2] : [0]).map((x) => [kind, along.clone().multiplyScalar(x), q] as [string, THREE.Vector3, THREE.Quaternion]);
    add("float", V(0, y * PY, -z * PZ), along, row, 0);
  };
  cross("corridor", 0.17, 0.36, 0.3);
  cross("corridor", 0.62, 0.8, -0.42);
  cross("corridor", 0.9, 0.12, Math.PI + 0.2);
  cross("bridge", 0.4, 0.58, -0.25);
  cross("bridge", 0.78, 0.47, 0.4);
  cross("bridge", 0.02, 0.95, 0.12);
  const bagged = ["court", "flight", "room", "court", "pavilion", "flight", "hall", "court", "flight", "stage", "lattice"];
  let take = 0;
  // the narrow castle of a phone has room for fewer
  const [rows, cols] = wide ? [5, 6] : [4, 5];
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const kind = bagged[take++ % bagged.length];
      const up = pick(ups);
      const front = pick([X, Y, Z, V(-1, 0, 0), V(0, 0, 1)].filter((f) => Math.abs(f.dot(up)) < 0.5));
      const size = kind === "flight" ? 1 + rnd() * 1.1 : kind === "pavilion" || kind === "stage" ? 1 : 1 + rnd() * 0.5;
      const x = ((rnd() * 1.3 + 0.1) * (take % 2 ? 1 : -1) * 7.4 + rnd() - 0.5) * s;
      const at = V(x, ((j + 0.15 + rnd() * 0.7) / rows) * PY, -((i + 0.15 + rnd() * 0.7) / cols) * PZ);
      const turn = facing(up, front).premultiply(new THREE.Quaternion().setFromAxisAngle(Z, (rnd() - 0.5) * 0.5));
      add("float", at, axis(kind, up, front), [[kind, V(0, 0, 0), turn]], hue(), size);
    }
  travels(units.filter((u) => u.role === "float"), R, random(3), hall);
  const still = new THREE.Quaternion();
  for (const [x, z] of [[-9.3, 0.05], [8.9, 0.4], [-8.6, 0.77]])
    for (let a = 0; a < PY / 14.4; a++) add("fixed", V((x * R) / 14.4, (a + 0.5) * 14.4, -z * PZ), Y, [["pillar", V(0, 0, 0), still]], 0);
  const lying = facing(Z, V(1, 0, 0));
  for (const [x, y] of [[9.6, 0.86], [-9.8, 0.42]])
    for (let a = 0; a < PZ / 14.4; a++) add("fixed", V((x * R) / 14.4, y * PY, -(a + 0.5) * 14.4), Y, [["pillar", V(0, 0, 0), lying]], 0);
  return units;
}

/** What hangs over the great floor in the first view: placed by hand, and only there. */
export function overture(kinds: { name: string; r: number; mid: [number, number, number] }[], wide: boolean) {
  const id = (name: string) => kinds.findIndex((k) => k.name === name);
  const rnd = random(21);
  const Y = V(0, 1, 0);
  const Z = V(0, 0, 1);
  const make = (kind: string, at: number[], up: THREE.Vector3, front: THREE.Vector3, size = 1, tilt = 0, hue = 0, route: number[][] = [], wait = 0, level = false): Unit => {
    const k = id(kind);
    const r = (kinds[k].r + V(...kinds[k].mid).length()) * size;
    const turn = facing(up, front).premultiply(new THREE.Quaternion().setFromAxisAngle(Z, tilt));
    return { at: V(at[0], at[1], at[2]), out: axis(kind, up, front), parts: [{ kind: k, at: V(0, 0, 0), turn, r, size }], r, seed: rnd(), role: "float", quarters: 0, hue, dark: 0, off: V(0, 0, 0), spin: 0, flare: 0, door: 1, doorTo: 1, own: true,
      ride: route.length ? { stops: [V(0, 0, 0), ...route.map(([x, y, z]) => V(x, y, z))], every: 4.6, age: 4.6 * (route.length + 1) - wait, level } : undefined };
  };
  const D = V(0, -1, 0);
  const L = V(-1, 0, 0);
  // the grand stair falls away from the floor's edge and stops in mid-air
  const stair = [0, 1].map((i) => make("flight", [0, -2.4 - i * 4.8, -21.4 - 3.6 - i * 7.2], Y, V(0, 0, -1), 4 / 3));
  for (const u of stair) u.role = "fixed";
  const list = wide
    ? [
        make("pavilion", [6.6, 17.8, -40.5], D, V(-0.35, 0, 0.94), 1.2, 0.1, 0, [[-0.1, 8.8, -6.3], [-5.1, 8.8, 3.5]], 1.4, true),
        make("court", [8.2, 10.6, -29.8], V(-0.4, -0.08, 0.91), Y, 1.35, 0.24, 0, [[-4.1, 1.6, 7.6], [-6.5, 4.4, -0.5]], 0.3),
        make("flight", [4.7, 2.1, -25.3], Y, L, 1.7, 0, 0, [[-6.3, 1.4, -1.5], [-8.7, 2.5, -11.4]], 2.6),
        make("flight", [-10.1, 16, -42.3], D, X, 1.8, 0.1, 0, [[5.4, -9.4, 3.6], [8.5, -9.4, -4.2]], 0.9),
        make("bridge", [2.4, 21.9, -25.5], V(0.35, 1, 0), Z, 1.2, 0, 0, [[0.9, -2, 8.4], [-6.2, -5.1, 6]], 3.4),
        make("room", [0.2, 19.2, -59], X, Z, 1.5, 0.15, 1, [[-3.9, -18.1, 6.4], [0.5, -17.5, -0.9]], 2),
        make("corridor", [-5, 26.9, -50.9], X, Z, 1.2, 0.2, 0, [[-1.1, -8, 4.8], [5.5, -3.3, -14.5]], 0.5, true),
      ]
    : [
        make("pavilion", [-3, 13.5, -40], Y, V(0.35, 0, 0.94), 1, 0.05, 0, [[2.5, 4.7, -3.8], [-1.1, 7.9, 5.1]], 1.6),
        make("court", [-1.4, 1.5, -35], V(-0.12, 0.05, 1), Y, 1.3, -0.26, 0, [[1, -7.6, -3], [0, -8.1, 5.4]], 0.3),
        make("court", [5.5, 19.5, -50], V(-0.3, -0.35, 0.88), Y, 1.3, 0.3, 0, [[-2.3, -5.9, -2], [-5.7, -2.1, -2.4]], 0.9),
      ];
  return [...stair, ...list];
}
