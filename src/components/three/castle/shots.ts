import * as THREE from "three";
import { CUT, FLASH, RING, SPARK, type Glow } from "./glow";
import type { Unit } from "./plan";

export type Shot = {
  from: THREE.Vector3;
  to: THREE.Vector3;
  t: number;
  /** Seconds it flies. */
  time: number;
  /** How the crescent leans. */
  lean: number;
  tone: THREE.Vector3;
  big: number;
  unit: Unit | null;
  hit: boolean;
};
type Spark = { p: THREE.Vector3; v: THREE.Vector3; age: number; life: number; tone: THREE.Vector3 };
type Burst = { p: THREE.Vector3; way: THREE.Vector3; t: number; big: number; tone: THREE.Vector3 };

const SPARKS = 90;

/** The sword's flying cuts: a crescent of the burning element races into the castle, and bursts where it lands. */
export class Shots {
  /** The nearest one still in the air, as seen from the eye, for the light it throws on the rooms it passes. */
  light = { at: new THREE.Vector3(), tone: new THREE.Vector3(), power: 0 };
  private flying: Shot[] = [];
  private bursts: Burst[] = [];
  private sparks: Spark[] = Array.from({ length: SPARKS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), age: 1, life: 0, tone: new THREE.Vector3() }));
  private next = 0;
  private T = { p: new THREE.Vector3(), u: new THREE.Vector3(), v: new THREE.Vector3(), w: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(), hot: new THREE.Vector3() };

  get busy() {
    return this.flying.length;
  }
  shoot(from: THREE.Vector3, to: THREE.Vector3, tone: THREE.Vector3, time: number, big: number, unit: Unit | null, wait = 0) {
    if (this.flying.length > 5) return 0;
    const far = from.distanceTo(to);
    const shot: Shot = { from: from.clone(), to: to.clone(), tone: tone.clone(), t: time + wait, time: 0.22 + far / 52, lean: (Math.random() - 0.5) * 2.4, big, unit, hit: false };
    this.flying.push(shot);
    return shot.time + wait;
  }
  private burst(p: THREE.Vector3, way: THREE.Vector3, tone: THREE.Vector3, time: number, big: number, n: number) {
    this.bursts.push({ p: p.clone(), way: way.clone(), t: time, big, tone: tone.clone() });
    if (this.bursts.length > 5) this.bursts.shift();
    for (let i = 0; i < n; i++) {
      const s = this.sparks[this.next++ % SPARKS];
      s.p.copy(p);
      s.v.set(Math.random() - 0.5, Math.random() - 0.35, Math.random() - 0.5).normalize().multiplyScalar(5 + Math.random() * 15 * big).addScaledVector(way, -4 - Math.random() * 7);
      s.age = 0;
      s.life = 0.45 + Math.random() * 0.75;
      s.tone.copy(tone);
    }
  }
  /** `eye` is where we are, `right`, `up` and `back` our own axes. */
  update(dt: number, time: number, eye: THREE.Vector3, axes: { right: THREE.Vector3; up: THREE.Vector3; back: THREE.Vector3 }, glow: Glow, few: boolean, landed: (s: Shot) => void) {
    const { p, u, v, w, a, b, hot } = this.T;
    this.light.power = 0;
    for (let i = this.flying.length - 1; i >= 0; i--) {
      const s = this.flying[i];
      const k = (time - s.t) / s.time;
      if (k < 0) continue;
      w.subVectors(s.to, s.from).normalize();
      if (k >= 1 && !s.hit) {
        s.hit = true;
        this.burst(s.to, w, s.tone, time, s.big, Math.round((few ? 16 : 30) * s.big));
        landed(s);
      }
      if (k > 1.25) {
        this.flying.splice(i, 1);
        continue;
      }
      // the crescent stands across its way, leaning; a few fading ones hang behind it
      a.crossVectors(w, axes.up).normalize();
      b.crossVectors(a, w);
      const c = Math.cos(s.lean);
      const d = Math.sin(s.lean);
      hot.set(1, 0.97, 0.92).lerp(s.tone, 0.45);
      for (let j = 0; j < (few ? 4 : 6); j++) {
        const q = k - j * 0.055;
        if (q < 0 || q > 1) continue;
        const e = q * (0.45 + 0.55 * q);
        p.lerpVectors(s.from, s.to, e).sub(eye);
        const size = (0.55 + 2.7 * Math.sqrt(e)) * (0.75 + 0.45 * s.big) * (1 - j * 0.05);
        u.copy(a).multiplyScalar(c * size).addScaledVector(b, d * size);
        v.copy(b).multiplyScalar(c * size).addScaledVector(a, -d * size);
        // tipped forward, so it cuts through the air and doesn't fly like a plate
        v.addScaledVector(w, size * 0.55);
        glow.add(CUT, p, u, v, s.tone, (j ? 0.5 : 2.1) * Math.pow(1 - j / 6, 1.6) * Math.min(1, q * 9), j, i + j * 0.37);
        if (j) continue;
        const power = 1 - 0.3 * q;
        if (power > this.light.power) {
          this.light.power = power * s.big;
          this.light.at.copy(p);
          this.light.tone.copy(s.tone);
        }
        u.copy(axes.right).multiplyScalar(size * 1.7);
        v.copy(axes.up).multiplyScalar(size * 1.7);
        glow.add(FLASH, p, u, v, s.tone, 0.3);
      }
    }
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const f = this.bursts[i];
      const k = (time - f.t) / 0.75;
      if (k >= 1) {
        this.bursts.splice(i, 1);
        continue;
      }
      p.subVectors(f.p, eye);
      const open = 1 - Math.pow(1 - k, 3);
      a.crossVectors(f.way, axes.up).normalize();
      b.crossVectors(a, f.way);
      const size = (0.6 + open * 7.5) * f.big;
      glow.add(RING, p, u.copy(a).multiplyScalar(size), v.copy(b).multiplyScalar(size), f.tone, 1.7 * Math.pow(1 - k, 1.5));
      const flash = Math.exp(-k * 7);
      const wide = (2.2 + 3.4 * flash) * f.big;
      hot.set(1, 0.9, 0.75).lerp(f.tone, 0.35);
      glow.add(FLASH, p, u.copy(axes.right).multiplyScalar(wide), v.copy(axes.up).multiplyScalar(wide), hot, 3.2 * flash);
      if (flash * f.big > this.light.power) {
        this.light.power = flash * 1.6 * f.big;
        this.light.at.copy(p).addScaledVector(f.way, -1.5);
        this.light.tone.copy(f.tone);
      }
    }
    for (const s of this.sparks) {
      if (s.age >= s.life) continue;
      s.age += dt;
      s.v.y -= 11 * dt;
      s.v.multiplyScalar(Math.exp(-0.9 * dt));
      s.p.addScaledVector(s.v, dt);
      p.subVectors(s.p, eye);
      const far = p.length();
      if (far > 70) continue;
      v.copy(s.v).multiplyScalar(0.035);
      u.crossVectors(s.v, p).setLength(0.022 + far * 0.0016);
      const left = 1 - s.age / s.life;
      hot.set(1, 0.92, 0.7).lerp(s.tone, 1 - left);
      glow.add(SPARK, p, u, v, hot, 2.6 * left);
    }
  }
}
