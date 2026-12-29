/** Per-frame scroll-derived values shared by every object in the WebGL scene. */
export const sceneState = {
  y: 0,
  vel: 0, // smoothed scroll velocity (px/s)
  h: 0, // scroll in viewport heights
  end: 0, // 0..1 progress of whole page
  suck: 0, // 0..1 how strongly the vortex is pulling (hero → manifesto)
  outro: 0, // 0..1 approaching the contact section
  work: 0, // 0..1 progress through the Work flythrough
  workRaw: -1, // unclamped work progress (negative = not reached yet)
  workVis: 0, // 0..1 visibility of the 3D gallery
  turned: 0, // how far the castle's gravity has been turned by dragging, in radians
  pulse: 0, // 0..1 energy from the last click/tap, decays quickly
  shape: 0, // 0..1 how much the particles have left the hero disc for a section shape
  px: 1, // how finely the 3D is drawn: its own pixels for each CSS pixel
  bias: 0, // how much finer textures are read than that (negative is finer)
  lite: false, // true once a device has shown it can't keep up: the scene drops what costs most
  covered: false, // true while the menu or the cart hides the whole page: nobody sees the scene then
  sub: false, // true on inner pages (case studies, policies): calm ambient scene
  warm: false, // true once the graphics chip has built every shader: nothing is drawn before that
};

export const smoothstep = (a: number, b: number, x: number) => {
  if (!Number.isFinite(a)) return 0; // that section isn't on this page
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
