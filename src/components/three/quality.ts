/**
 * Keeps the 3D scene smooth and sharp on whatever device it meets. It watches how long pictures take, all the
 * time, and what makes them late. When it is the number of pixels, the scene is drawn with fewer of them (and
 * rebuilt at full sharpness, see finish.ts). When it is the processor, fewer pixels would only look worse:
 * then the scene is drawn less often, but evenly.
 */
type Level = { px: number; smooth: boolean };
const LEVELS: Level[] = [
  { px: 0.8, smooth: false }, // only when nothing else has helped: soft, but it moves
  { px: 1, smooth: false },
  { px: 1, smooth: true },
  { px: 1.25, smooth: false },
  { px: 1.25, smooth: true },
  { px: 1.5, smooth: true },
  { px: 1.75, smooth: true },
  { px: 2, smooth: true },
];
/** The lowest entry that still looks crisp. Slow phones get fewer pictures before they get fewer pixels. */
const CRISP = 3;
const work = (l: Level) => l.px * l.px * (l.smooth ? 1.3 : 1);
const WINDOW = 45; // pictures, or
const LONG = 0.85; // seconds, whichever is over first
const SLOWEST = 34.5; // ms between two pictures
const HOPELESS = 110; // ms a picture takes on a device without a graphics chip

type Trial = { way: "down" | "up" | "faster" | "rich"; before: number; level: number; every: number; lite: boolean };

export class Quality {
  /** Which entry of LEVELS is in use. */
  level: number;
  /** The scene leaves out what costs most. */
  lite = false;
  /** A new picture at every how many refreshes of the screen. */
  every = 1;
  /** Milliseconds between two refreshes of the screen. */
  gap = 16.7;
  private most: number;
  private capped = false;
  private time = 0;
  private busy = 0;
  private frames = 0;
  private skip = 20;
  private slow = 0;
  private good = 0;
  private long = 0;
  /** The change being tried, and how things were before it. */
  private trial: Trial | null = null;
  private now = 0;
  /** Until when these are not tried again: fewer pixels, more pixels, more pictures, a richer scene. */
  private solid = 0;
  private ceiling: { level: number; until: number };
  private patience = 40;
  private faster = 0;
  private rich = 0;

  constructor(start: number, most: number) {
    this.most = Math.min(most, LEVELS.length - 1);
    this.level = Math.min(start, this.most);
    this.ceiling = { level: this.most, until: 0 };
  }
  get px() {
    return LEVELS[this.level].px;
  }
  get smooth() {
    return LEVELS[this.level].smooth;
  }
  /** Rebuild the picture at the screen's own sharpness. */
  get sharp() {
    return this.level > 0;
  }

  /** The screen has shown how fast it refreshes. Screens that do it 90 or 120 times a second get 45 or 60 pictures: more would only make the phone hot. */
  refresh(gap: number) {
    if (this.capped || Math.abs(gap - this.gap) < 0.8) return;
    // many screens change their pace all the time, faster while they are touched: the pictures keep theirs
    const aim = this.gap * this.every;
    this.gap = gap;
    this.every = Math.max(this.usual, Math.round(aim / gap));
    this.time = this.busy = this.frames = 0;
    this.trial = null;
  }
  private get usual() {
    return Math.max(1, Math.ceil(15.5 / this.gap));
  }

  /** Takes the seconds since the last picture and the milliseconds our own code needed for this one. True when something has changed. */
  frame(dt: number, busy: number): boolean {
    this.now += dt;
    this.long = dt > 0.2 ? this.long + 1 : Math.max(0, this.long - 0.2);
    if (dt > 0.2 && this.long < 3) {
      // the page was in the background, or something loaded: not the scene's fault. More of them are
      this.time = this.busy = this.frames = 0;
      this.skip = 6;
      return false;
    }
    if (this.skip > 0) {
      this.skip -= Math.max(1, dt / 0.02);
      return false;
    }
    this.time += dt;
    this.busy += busy;
    if (++this.frames < WINDOW && this.time < LONG) return false;
    const avg = (this.time / this.frames) * 1000;
    const own = this.busy / this.frames;
    this.time = this.busy = this.frames = 0;
    return this.judge(avg, own);
  }

  private to(way: Trial["way"], before: number, change: { level?: number; every?: number; lite?: boolean }) {
    this.trial = { way, before, level: this.level, every: this.every, lite: this.lite };
    return this.set(change);
  }
  private set(change: { level?: number; every?: number; lite?: boolean }) {
    this.level = change.level ?? this.level;
    this.every = change.every ?? this.every;
    this.lite = change.lite ?? this.lite;
    this.skip = 8; // the change itself costs a hitch
    this.slow = this.good = 0;
    return true;
  }
  /** Fewer pictures, evenly spaced. */
  private slower() {
    if (this.gap * (this.every + 1) > SLOWEST) return false;
    this.faster = this.now + this.patience;
    this.patience *= 3;
    this.solid = 0; // there is more time for each picture now: pixels may count again
    return this.set({ every: this.every + 1 });
  }
  /** The next entry down that should be fast enough: the work goes with the number of pixels. */
  private fit(avg: number, aim: number, floor: number) {
    const want = (work(LEVELS[this.level]) * aim) / avg;
    let level = this.level - 1;
    while (level > floor && work(LEVELS[level]) > want * 1.15) level--;
    return level;
  }

  private judge(avg: number, own: number): boolean {
    const t = this.trial;
    this.trial = null;
    const aim = this.gap * this.every;
    if (this.capped && avg < 25) {
      this.capped = false; // the battery saver is off again
      return false;
    }
    if (t && t.way !== "down" && avg > Math.max(aim * 1.1, t.way === "faster" ? 0 : t.before * 1.12)) {
      // too much: back again, and not another try for a while
      if (t.way === "faster") {
        this.faster = this.now + this.patience;
        this.patience *= 3;
      } else if (t.way === "rich") this.rich = this.now + 600;
      else this.ceiling = { level: t.level, until: this.now + 90 };
      return this.set({ level: t.level, every: t.every, lite: t.lite });
    }
    if (t?.way === "down" && avg > t.before * 0.93) {
      // it wasn't the pixels: put them back
      this.solid = this.now + 60;
      this.set({ level: t.level });
      if (this.every === 1 && avg > 30.5 && avg < 36.5 && own < 12) {
        // battery savers hold the whole screen at 30 pictures a second
        this.capped = true;
        this.gap = 33.3;
      } else if (!this.slower()) this.lite = true;
      return true;
    }
    if (avg > HOPELESS && own < avg / 2 && this.level > 0) {
      // straight to the bottom, and up again from there if that was too much
      this.solid = 0;
      return this.set({ level: 0, lite: true, every: Math.max(1, Math.floor(SLOWEST / this.gap)) });
    }
    if (avg > aim * 1.22) {
      this.good = 0;
      // one slow moment is no reason, two in a row are
      if (++this.slow < (avg > aim * 1.7 ? 1 : 2)) return false;
      if (own > aim * 0.6 && this.slower()) return true;
      const last = this.gap * (this.every + 1) > SLOWEST;
      const floor = last ? (this.lite ? 0 : 1) : Math.min(CRISP, this.most - 1);
      if (this.level > floor && this.now > this.solid) return this.to("down", avg, { level: this.fit(avg, aim, floor) });
      if (this.slower()) return true;
      this.slow = 0;
      return !this.lite && this.set({ lite: true });
    }
    this.slow = 0;
    if (avg > aim * 1.09) {
      this.good = 0;
      return false;
    }
    if (++this.good < 7) return false;
    this.good = 0;
    // there is power to spare: first a crisp picture, then more pictures, then the rest
    const top = this.now < this.ceiling.until ? this.ceiling.level : this.most;
    if (this.level < Math.min(CRISP, top)) return this.to("up", avg, { level: this.level + 1 });
    if (this.lite && this.now > this.rich) return this.to("rich", avg, { lite: false });
    if (this.every > this.usual && this.now > this.faster && own < this.gap * (this.every - 1) * 0.5) return this.to("faster", avg, { every: this.every - 1 });
    if (this.level < top) return this.to("up", avg, { level: this.level + 1 });
    return false;
  }
}

/** How this device begins and how far it may go, as entries of LEVELS, and how sharp its finished picture is. */
export function sharpness(): { start: number; most: number; screen: number } {
  const real = window.devicePixelRatio || 1;
  const upTo = (px: number) => LEVELS.reduce((best, l, i) => (l.px <= Math.max(px, 1) + 0.01 ? i : best), 2);
  if (window.innerWidth >= 768) {
    const best = upTo(Math.min(real, 1.5));
    return { start: best, most: best, screen: Math.min(real, 2) };
  }
  const { deviceMemory, hardwareConcurrency } = navigator as Navigator & { deviceMemory?: number };
  const android = /Android/.test(navigator.userAgent);
  const strong = !android || ((deviceMemory ?? 4) >= 8 && hardwareConcurrency >= 8);
  const weak = android && ((deviceMemory ?? 4) <= 3 || hardwareConcurrency <= 4);
  const most = upTo(Math.min(real, strong ? 2 : weak ? 1.5 : 1.75));
  return { start: Math.min(most, strong ? 6 : weak ? 4 : 5), most, screen: Math.min(real, strong ? 3 : weak ? 2 : 2.25) };
}
