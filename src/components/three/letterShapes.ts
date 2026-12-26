import * as THREE from "three";

type P = [number, number];
/** A brush-like bar from a to b, thicker at one end. */
const bar = (a: P, b: P, wa: number, wb: number): P[] => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = Math.hypot(dx, dy);
  const nx = -dy / l;
  const ny = dx / l;
  return [
    [a[0] + nx * wa, a[1] + ny * wa],
    [a[0] - nx * wa, a[1] - ny * wa],
    [b[0] - nx * wb, b[1] - ny * wb],
    [b[0] + nx * wb, b[1] + ny * wb],
  ];
};
/** The two small strokes that turn ko into go and to into do. */
const marks = (x: number, y: number): P[][] => [bar([x, y], [x + 0.13, y - 0.26], 0.085, 0.05), bar([x + 0.24, y + 0.07], [x + 0.37, y - 0.19], 0.085, 0.05)];

/** Manga sound letters, drawn by hand as slanted strokes about one unit tall. */
const STROKES: Record<string, P[][]> = {
  go: [
    [[-0.58, 0.44], [-0.6, 0.2], [0.18, 0.27], [0.1, -0.3], [-0.62, -0.38], [-0.58, -0.62], [0.36, -0.52], [0.46, 0.52]],
    ...marks(0.5, 0.86),
  ],
  do: [
    [[-0.4, 0.74], [-0.1, 0.7], [-0.13, 0.3], [0.44, 0.0], [0.36, -0.28], [-0.15, 0.0], [-0.2, -0.7], [-0.46, -0.66]],
    ...marks(0.24, 0.82),
  ],
  ba: [
    [[-0.3, 0.46], [-0.06, 0.38], [-0.3, -0.24], [-0.62, -0.62], [-0.78, -0.5], [-0.48, -0.1]],
    [[0.04, 0.5], [0.3, 0.42], [0.52, 0.0], [0.76, -0.44], [0.48, -0.6], [0.26, -0.1]],
    ...marks(0.42, 0.86),
  ],
  n: [
    bar([-0.6, 0.5], [-0.16, 0.24], 0.15, 0.09),
    [[-0.6, -0.3], [-0.56, -0.6], [-0.1, -0.5], [0.34, -0.14], [0.68, 0.5], [0.5, 0.56], [0.16, 0.06], [-0.2, -0.22]],
  ],
  bang: [
    [[-0.16, 0.78], [0.24, 0.84], [0.06, -0.24], [-0.14, -0.26]],
    [[-0.18, -0.44], [0.08, -0.42], [0.05, -0.7], [-0.2, -0.72]],
  ],
};

export type Letter = keyof typeof STROKES;

/** Every point twice, once for each half, so a letter can be cut in two by the shader. */
function halves(g: THREE.BufferGeometry) {
  const flat = g.index ? g.toNonIndexed() : g;
  const out = new THREE.BufferGeometry();
  const n = flat.attributes.position.count;
  for (const name of ["position", "normal"]) {
    const a = flat.attributes[name].array as Float32Array;
    const b = new Float32Array(a.length * 2);
    b.set(a);
    b.set(a, a.length);
    out.setAttribute(name, new THREE.BufferAttribute(b, 3));
  }
  out.setAttribute("aHalf", new THREE.BufferAttribute(new Float32Array(n * 2).map((_, i) => (i < n ? 1 : -1)), 1));
  flat.dispose();
  g.dispose();
  return out;
}

export function letterGeometry(name: string, thick: number, grow = 0) {
  const shapes = STROKES[name].map((pts) => {
    const flip = THREE.ShapeUtils.area(pts.map((p) => new THREE.Vector2(...p))) < 0;
    const list = flip ? [...pts].reverse() : pts;
    return new THREE.Shape(list.map((p) => new THREE.Vector2(...p)));
  });
  const g = new THREE.ExtrudeGeometry(shapes, {
    depth: thick,
    bevelEnabled: grow > 0,
    bevelSize: grow,
    bevelThickness: grow * 0.6,
    bevelSegments: 1,
  });
  g.translate(0, 0, -thick / 2);
  return halves(g);
}
