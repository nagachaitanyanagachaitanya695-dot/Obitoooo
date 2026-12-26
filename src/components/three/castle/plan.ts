import * as THREE from "three";

/** The castle repeats every PZ metres in depth and PY in height. */
export const CELL = 7.2;
const NZ = 12;
const NY = 8;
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
 * Two endless walls of rooms with a bottomless drop between them. Rooms come in districts, and
 * every district has its own idea of which way is down.
 */
export function plan(kinds: { name: string; r: number; mid: [number, number, number] }[], R: number, seed = 6) {
  const rnd = random(seed);
  const pick = <T>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];
  const id = (name: string) => kinds.findIndex((k) => k.name === name);
  const units: Unit[] = [];
  const hue = () => {
    const h = rnd();
    return h < 0.7 ? 0 : h < 0.83 ? 1 : 2; // gold, red lanterns, moonlit paper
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
    });
    return units[units.length - 1];
  };

  for (const side of [-1, 1]) {
    const inn = V(-side, 0, 0);
    const own: number[][] = Array.from({ length: NY }, () => Array(NZ).fill(-1));
    const parts: { g: string; d: number; i: number; j: number; w: number; h: number; hue: number; big: boolean }[] = [];
    let bag: string[] = [];
    for (const [i, j, w, h, g, d, hue, big] of side < 0 ? LEFT : RIGHT) {
      parts.push({ g, d, i, j, w, h, hue, big: !!big });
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
        parts.push({ g, d: pick(big ? [0, 2.7] : [0, 0, 2.7, 2.7, 5.4]), i, j, w: w0, h: h0, hue: hue(), big });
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
            add("turn", V(x + side * 2.2, y, z), inn, [["court", V(0, 0, 0), facing(inn, f)]], 0);
            continue;
          }
          const up = { up: V(0, 1, 0), down: V(0, -1, 0), left: V(0, 0, 1), right: V(0, 0, -1) }[q.g]!;
          const turn = facing(up, inn);
          if (q.big && (b % 2 || b + 1 < q.w)) {
            // a great room, twice the size, where two would stand
            if (b % 2) continue;
            const k = rnd();
            const name = k < 0.5 ? "room" : k < 0.8 ? "hall" : "steps";
            add("slide", V(x + side * 5.4, y, z - CELL / 2), inn, [[name, up.clone().multiplyScalar(-3.6), turn]], q.hue === 2 ? 0 : q.hue, 2).dark = 0;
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
          // a roof where the storey above stands far enough back
          const s = q.g === "up" ? 1 : -1;
          const top = s > 0 ? a === q.h - 1 : a === 0;
          if ((q.g === "up" || q.g === "down") && top) {
            const above = parts[own[(q.j + (s > 0 ? q.h : -1) + NY) % NY][q.i + b]];
            if (above.d <= q.d - 5.3) {
              stack.push(["eaves", V(0, s * 3.6, 0), turn]);
              role = "slide";
            }
          }
          const u = add(role, V(x + side * 2.7, y, z), inn, stack, rnd() < 0.75 ? q.hue : hue());
          if (q.h * q.w > 4) u.dark *= 0.5;
        }
    }
  }

  // ---- what spans and hangs in the open, each piece with its own idea of down
  const wide = R > 11;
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
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 6; i++) {
      const kind = bagged[take++ % bagged.length];
      const up = pick(ups);
      const front = pick([X, Y, Z, V(-1, 0, 0), V(0, 0, 1)].filter((f) => Math.abs(f.dot(up)) < 0.5));
      const size = kind === "flight" ? 1 + rnd() * 1.1 : kind === "pavilion" || kind === "stage" ? 1 : 1 + rnd() * 0.5;
      const x = ((rnd() * 1.3 + 0.1) * (take % 2 ? 1 : -1) * 7.4 + rnd() - 0.5) * s;
      const at = V(x, ((j + 0.15 + rnd() * 0.7) / 5) * PY, -((i + 0.15 + rnd() * 0.7) / 6) * PZ);
      const turn = facing(up, front).premultiply(new THREE.Quaternion().setFromAxisAngle(Z, (rnd() - 0.5) * 0.5));
      add("float", at, axis(kind, up, front), [[kind, V(0, 0, 0), turn]], hue(), size);
    }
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
  const make = (kind: string, at: number[], up: THREE.Vector3, front: THREE.Vector3, size = 1, tilt = 0, hue = 0): Unit => {
    const k = id(kind);
    const r = (kinds[k].r + V(...kinds[k].mid).length()) * size;
    const turn = facing(up, front).premultiply(new THREE.Quaternion().setFromAxisAngle(Z, tilt));
    return { at: V(at[0], at[1], at[2]), out: axis(kind, up, front), parts: [{ kind: k, at: V(0, 0, 0), turn, r, size }], r, seed: rnd(), role: "float", quarters: 0, hue, dark: 0 };
  };
  const D = V(0, -1, 0);
  const L = V(-1, 0, 0);
  // the grand stair falls away from the floor's edge and stops in mid-air
  const stair = [0, 1].map((i) => make("flight", [0, -2.4 - i * 4.8, -21.4 - 3.6 - i * 7.2], Y, V(0, 0, -1), 4 / 3));
  for (const u of stair) u.role = "fixed";
  const list = wide
    ? [
        make("pavilion", [5.5, 19.5, -39.5], D, V(-0.35, 0, 0.94), 1.2, 0.1),
        make("court", [8.2, 10.6, -29.8], V(-0.4, -0.08, 0.91), Y, 1.35, 0.24),
        make("flight", [2.5, 4, -27], Y, L, 1.7, 0),
        make("flight", [-9.4, 15.4, -44.7], D, X, 1.8, 0.1),
        make("bridge", [4, 21, -27], V(0.35, 1, 0), Z, 1.2, 0, 0),
        make("room", [-0.5, 19, -57], X, Z, 1.5, 0.15, 1),
        make("corridor", [-6, 25, -50], X, Z, 1.2, 0.2),
      ]
    : [
        make("pavilion", [3, 20.5, -34], D, V(-0.35, 0, 0.94), 1, 0.12),
        make("court", [-1.4, 1.5, -35], V(-0.12, 0.05, 1), Y, 1.3, -0.26),
        make("court", [6.5, 19.5, -50], V(-0.3, -0.35, 0.88), Y, 1.3, 0.3),
        make("flight", [4, 9, -25], D, L, 1.4, 0.1),
        make("bridge", [0, 20, -22], V(0.4, 1, 0), Z, 0.9, 0),
      ];
  return [...stair, ...list];
}
