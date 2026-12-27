import * as THREE from "three";

/** One building block, as three models: close up, middle distance, far away. */
export type Kind = {
  name: string;
  lods: [start: number, count: number][];
  mid: [number, number, number];
  r: number;
  lamps: [number, number, number, number][];
};
export type Kit = {
  kinds: Kind[];
  shape: Record<string, THREE.InterleavedBufferAttribute>;
  index: Uint16Array;
  wood: THREE.Texture;
  light: THREE.Texture;
  dispose: () => void;
};

/** Browsers keep these files for good, so a new version of the castle needs a new folder. */
const AT = "/castle/1/";

async function picture(name: string, srgb: boolean, signal: AbortSignal) {
  const get = async (file: string) => {
    const res = await fetch(AT + file, { signal });
    if (!res.ok) throw new Error(`${file} ${res.status}`);
    return createImageBitmap(await res.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" });
  };
  // Older browsers can't open the smaller format
  const image = await get(`${name}.avif`).catch((e) => {
    if (signal.aborted) throw e;
    return get(`${name.replace("2k", "1k")}.webp`);
  });
  const t = new THREE.Texture(image);
  t.flipY = false;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = srgb ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.generateMipmaps = srgb;
  t.minFilter = srgb ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

async function shapes(signal: AbortSignal) {
  const res = await fetch(`${AT}castle.bin`, { signal });
  if (!res.ok || !res.body) throw new Error(`castle ${res.status}`);
  const data = await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const size = new DataView(data).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, size))) as {
    verts: number;
    index: number;
    kinds: Kind[];
  };
  const from = 4 + size;
  // 24 bytes a corner: place and kind, normal and gloss, wood, light, door slide
  const words = new THREE.InterleavedBuffer(new Int16Array(data, from, head.verts * 12), 12);
  const lights = new THREE.InterleavedBuffer(new Uint16Array(data, from, head.verts * 12), 12);
  const bytes = new THREE.InterleavedBuffer(new Int8Array(data, from, head.verts * 24), 24);
  return {
    kinds: head.kinds,
    index: new Uint16Array(data, from + head.verts * 24, head.index),
    shape: {
      aAt: new THREE.InterleavedBufferAttribute(words, 4, 0),
      aFace: new THREE.InterleavedBufferAttribute(bytes, 4, 8, true),
      aSheet: new THREE.InterleavedBufferAttribute(words, 2, 6),
      aLight: new THREE.InterleavedBufferAttribute(lights, 2, 8, true),
      aSlide: new THREE.InterleavedBufferAttribute(words, 2, 10),
    },
  };
}

/** Loads the castle's shapes, its painted wood and the light worked out for it in advance. */
export async function loadKit(small: boolean, signal: AbortSignal): Promise<Kit> {
  const size = small ? "1k" : "2k";
  const [shape, wood, light] = await Promise.all([
    shapes(signal),
    picture(`wood-${size}`, true, signal),
    picture(`light-${size}`, false, signal),
  ]);
  wood.anisotropy = small ? 4 : 8; // boards and paper walls are mostly seen at a slant
  return {
    ...shape,
    wood,
    light,
    dispose: () => {
      wood.dispose();
      light.dispose();
    },
  };
}
