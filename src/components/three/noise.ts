import * as THREE from "three";

/** A cloudy picture that repeats without a seam. Red and green hold two different patterns. */
export function cloudTexture(size = 256) {
  const data = new Uint8Array(size * size * 4);
  const hash = (x: number, y: number, s: number) => {
    let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const layer = (px: number, py: number, n: number, s: number) => {
    const x = (px / size) * n;
    const y = (py / size) * n;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    let fx = x - x0;
    let fy = y - y0;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    const x1 = (x0 + 1) % n;
    const y1 = (y0 + 1) % n;
    const a = hash(x0, y0, s) * (1 - fx) + hash(x1, y0, s) * fx;
    const b = hash(x0, y1, s) * (1 - fx) + hash(x1, y1, s) * fx;
    return a * (1 - fy) + b * fy;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      for (let c = 0; c < 2; c++) {
        let v = 0;
        let amp = 0.5;
        for (let o = 0; o < 5; o++) {
          v += layer(x, y, 4 << o, o + c * 9) * amp;
          amp *= 0.55;
        }
        data[i + c] = Math.min(255, (v / 1.055) * 255);
      }
      data[i + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
