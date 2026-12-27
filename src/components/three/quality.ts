/**
 * Keeps the 3D scene smooth on whatever device it meets. It watches how long frames take, all the time:
 * a phone that falls behind (or gets hot) draws fewer pixels at once, one with power to spare draws more.
 */
const SHARP = [0.55, 0.7, 0.85, 1, 1.25, 1.5, 1.75, 2];
const LOW = 1; // the lowest entry that still looks good; the one under it is for when nothing else helped
const WINDOW = 40; // frames, or
const LONG = 0.9; // seconds, whichever is over first

export class Quality {
  /** Which entry of SHARP is in use. */
  step: number;
  /** True when fewer pixels alone don't help: the scene leaves out what costs most. */
  lite = false;
  private most: number;
  private time = 0;
  private frames = 0;
  private skip = 20;
  private slow = 0;
  private good = 0;
  /** The change being tried: how frames were before it. */
  private trial: { way: 1 | -1; before: number; from: number; lite: boolean } | null = null;
  /** When it may try to put back what it left out. */
  private again = 0;
  /** Battery savers hold phones at 30 frames. Fewer pixels don't change that. */
  private held = false;
  /** Until when fewer pixels are not tried: they made no difference, something else is slow. */
  private solid = 0;
  /** Very long frames in a row. */
  private long = 0;
  /** Steps that were too much for it are not tried again for a while. */
  private ceiling: { step: number; until: number };
  private now = 0;

  constructor(start: number, most: number) {
    const near = (v: number) => SHARP.reduce((a, s, i) => (Math.abs(s - v) < Math.abs(SHARP[a] - v) ? i : a), 0);
    this.most = near(most);
    this.step = Math.max(LOW, Math.min(near(start), this.most));
    this.ceiling = { step: this.most, until: 0 };
  }
  get sharpness() {
    return SHARP[this.step];
  }

  /** Takes the time since the last frame, in seconds. Returns true when `sharpness` or `lite` has changed. */
  frame(dt: number): boolean {
    this.now += dt;
    this.long = dt > 0.2 ? this.long + 1 : 0;
    if (this.long === 1 || this.long === 2) {
      // the page was in the background, or something loaded: not the scene's fault. More of them are
      this.time = this.frames = 0;
      this.skip = 6;
      return false;
    }
    if (this.skip > 0) {
      this.skip -= Math.max(1, dt / 0.02);
      return false;
    }
    this.time += dt;
    if (++this.frames < WINDOW && this.time < LONG) return false;
    const avg = this.time / this.frames;
    this.time = this.frames = 0;
    return this.judge(avg);
  }

  /** The next entry down that should be fast enough: the work goes with the number of pixels. */
  private fit(avg: number) {
    const want = this.sharpness * Math.sqrt(1 / 60 / avg) * 1.1;
    let step = this.step - 1;
    while (step > LOW && SHARP[step] > want) step--;
    return step;
  }

  private to(step: number, way: 1 | -1, before: number) {
    this.trial = { way, before, from: this.step, lite: this.lite };
    this.step = step;
    this.skip = 8; // the change itself costs a hitch
    this.slow = this.good = 0;
    return true;
  }

  private judge(avg: number) {
    const t = this.trial;
    this.trial = null;
    if (t?.way === 1 && avg > Math.max(1 / 54, t.before * 1.12)) {
      // too much: back again, and not another try for a minute and a half
      if (t.lite && !this.lite) this.again = this.now + 600;
      else this.ceiling = { step: t.from, until: this.now + 90 };
      this.step = t.from;
      this.lite = t.lite;
      this.skip = 8;
      return true;
    }
    if (t?.way === -1 && avg > t.before * 0.93) {
      this.skip = 8;
      if (!this.lite) {
        // not the pixels, then: put them back, and see if it helps to leave things out
        this.lite = true;
        this.step = t.from;
        this.solid = this.now + 60;
        this.trial = { ...t, before: avg };
        return true;
      }
      if (avg > 0.0305 && avg < 0.0365 && !this.held) {
        // nothing helps, so nothing was wrong
        this.held = true;
        this.lite = false;
        this.step = t.from;
        return true;
      }
    }
    const late = avg > (this.held ? 1 / 25 : 1 / 49);
    if (late) {
      this.good = 0;
      // one slow moment is no reason, two in a row are
      if (++this.slow < (avg > 1 / 30 ? 1 : 2)) return false;
      if (this.step > LOW && this.now > this.solid) return this.to(this.fit(avg), -1, avg);
      this.slow = 0;
      if (!this.lite) {
        this.lite = true;
        this.skip = 8;
        return true;
      }
      if (this.step !== LOW || avg < 1 / 32) return false;
      return this.to(0, -1, avg);
    }
    this.slow = 0;
    if (this.held || avg > 1 / 56) {
      this.good = 0;
      return false;
    }
    if (++this.good < 7) return false;
    const top = this.now < this.ceiling.until ? this.ceiling.step : this.most;
    if (this.step < top) return this.to(this.step + 1, 1, avg);
    this.good = 0;
    if (!this.lite || this.now < this.again || this.sharpness < 1) return false;
    this.trial = { way: 1, before: avg, from: this.step, lite: true };
    this.lite = false;
    this.skip = 8;
    return true;
  }
}

/** Phones start a little less sharp, unless they are strong ones. Returns where to start and how far to go. */
export function sharpness(): [start: number, most: number] {
  const real = window.devicePixelRatio || 1;
  if (window.innerWidth >= 768) return [Math.min(real, 1.5), Math.min(real, 1.5)];
  const { deviceMemory, hardwareConcurrency } = navigator as Navigator & { deviceMemory?: number };
  const android = /Android/.test(navigator.userAgent);
  if (!android) return [Math.min(real, 1.5), Math.min(real, 2)];
  const strong = (deviceMemory ?? 4) >= 8 && hardwareConcurrency >= 8;
  const weak = (deviceMemory ?? 4) <= 3 || hardwareConcurrency <= 4;
  return [Math.min(real, strong ? 1.5 : weak ? 1 : 1.25), Math.min(real, strong ? 2 : weak ? 1.25 : 1.75)];
}
