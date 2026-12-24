import * as THREE from "three";

/** Particle shapes; the numbers match the branches in `particlesVertex`. */
export const SHAPE = { disc: 0, sphere: 1, helix: 2, blackHole: 3, tunnel: 4, galaxy: 5, brain: 6 } as const;

type Stage = { selector: string; shape: number; side: -1 | 0 | 1; glow: number };

/** Which shape sits behind each homepage section, in page order. `side` applies to wide screens only. */
export const STAGES: Stage[] = [
  { selector: "#top", shape: SHAPE.disc, side: 0, glow: 1 },
  { selector: "#manifesto", shape: SHAPE.sphere, side: 0, glow: 0.55 },
  { selector: "#work", shape: SHAPE.tunnel, side: 0, glow: 0.6 },
  { selector: "#projects", shape: SHAPE.galaxy, side: 1, glow: 0.7 },
  { selector: "#services", shape: SHAPE.helix, side: 1, glow: 0.9 },
  { selector: "#shop", shape: SHAPE.blackHole, side: 0, glow: 0.7 },
  { selector: "#ads", shape: SHAPE.sphere, side: 1, glow: 0.7 },
  { selector: "#about", shape: SHAPE.brain, side: 1, glow: 0.9 },
  { selector: "#process", shape: SHAPE.helix, side: -1, glow: 0.7 },
  { selector: "#pricing", shape: SHAPE.galaxy, side: 0, glow: 0.6 },
  { selector: "#book", shape: SHAPE.blackHole, side: 1, glow: 0.7 },
  { selector: "#faq", shape: SHAPE.sphere, side: -1, glow: 0.7 },
  { selector: "#terminal", shape: SHAPE.brain, side: 0, glow: 0.7 },
  { selector: "#contact", shape: SHAPE.disc, side: 0, glow: 1 },
];

/** Points on a folded two-hemisphere brain surface with cerebellum and stem, front facing +x. */
export function brainPoints(count: number) {
  const out = new Float32Array(count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const part = Math.random();
    v.randomDirection();
    if (part < 0.86) {
      const side = v.z < 0 ? -1 : 1;
      // Meandering ridges: keep points near the crest of each fold so the grooves read as dark lines
      for (let tries = 0; tries < 12; tries++) {
        const warp = Math.sin(v.y * 6 + v.x * 3) * 1.2 + Math.sin(v.x * 9 - v.y * 4) * 0.7;
        const fold = Math.abs(Math.sin(v.x * 9 + v.z * 6 * side + warp));
        if (fold > 0.45 || Math.random() < 0.06) break;
        v.randomDirection();
      }
      const s = v.z < 0 ? -1 : 1;
      const flat = v.y < -0.25 ? 0.62 : 1;
      out[i * 3] = v.x * 1.55 + (v.x > 0 ? -0.05 : 0.08);
      out[i * 3 + 1] = v.y * 1.12 * flat * (1 - 0.12 * v.x) + 0.2;
      out[i * 3 + 2] = v.z * 1.05 + s * 0.07;
    } else if (part < 0.96) {
      const band = Math.round(v.y * 7) / 7;
      const r = Math.sqrt(Math.max(0, 1 - band * band)) / Math.max(1e-3, Math.hypot(v.x, v.z));
      out[i * 3] = v.x * r * 0.5 - 0.95;
      out[i * 3 + 1] = band * 0.36 - 0.72;
      out[i * 3 + 2] = v.z * r * 0.68;
    } else {
      const t = Math.random(), a = Math.random() * Math.PI * 2;
      out[i * 3] = -0.4 - t * 0.22 + Math.cos(a) * 0.15;
      out[i * 3 + 1] = -0.55 - t * 0.95;
      out[i * 3 + 2] = Math.sin(a) * 0.15;
    }
  }
  return out;
}
