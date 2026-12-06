/** Per-frame scroll-derived values shared by every object in the WebGL scene. */
export const sceneState = {
  y: 0,
  vel: 0, // smoothed scroll velocity (px/s)
  h: 0, // scroll in viewport heights
  end: 0, // 0..1 progress of whole page
  suck: 0, // 0..1 how strongly the vortex is pulling (hero → about)
  outro: 0, // 0..1 approaching the contact section
};

export const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
