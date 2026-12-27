import * as THREE from "three";
import { sceneState, smoothstep } from "./sceneState";

/** Homepage sections in page order. */
export const SECTIONS = [
  "#top",
  "#store",
  "#manifesto",
  "#work",
  "#projects",
  "#services",
  "#shop",
  "#ads",
  "#about",
  "#process",
  "#pricing",
  "#book",
  "#faq",
  "#terminal",
  "#contact",
];

/** Follows the scroll as one smooth number: 2.5 is halfway from the third section to the fourth. */
export class SectionTracker {
  at = 0;
  private tops: number[] = [];
  private age = Infinity;
  private vh = 0;

  update(delta: number) {
    const s = sceneState;
    const vh = window.innerHeight;
    let target = 8; // inner pages: the calm "about" look
    if (!s.sub) {
      // measured now and then, and at once when the window takes another shape
      if (++this.age > 40 || Math.abs(vh - this.vh) > vh * 0.15) {
        this.age = 0;
        this.vh = vh;
        this.tops = SECTIONS.map((id) => {
          const el = document.querySelector(id);
          return el ? el.getBoundingClientRect().top + window.scrollY : NaN;
        });
      }
      target = 0;
      const centre = s.y + vh / 2;
      for (let i = 1; i < SECTIONS.length; i++) {
        const from = this.tops[i] - (i < 3 ? 0.3 : 0) * vh;
        target += smoothstep(from, from + 0.6 * vh, centre);
      }
    }
    this.at = THREE.MathUtils.damp(this.at, target, 6, Math.min(delta, 0.2));
    if (Math.abs(this.at - target) < 0.002) this.at = target;
    return this.at;
  }
}

/** Mixes the settings of the two sections around `at` into `out`. */
export function blendLooks(looks: number[][], at: number, out: number[]) {
  const i = Math.min(Math.floor(at), looks.length - 1);
  const a = looks[i];
  const b = looks[Math.min(i + 1, looks.length - 1)];
  for (let k = 0; k < a.length; k++) out[k] = a[k] + (b[k] - a[k]) * (at - i);
  return out;
}
