import * as THREE from "three";
import { glowFragment, glowVertex } from "./shader";

/** What a piece of light looks like. */
export const FLASH = 0;
export const RING = 1;
export const SPARK = 2;
export const CUT = 3;
export const BEAM = 4;

const WIDTH = 16;

/** Light without a surface: flashes, shock rings, sparks, flying cuts and the light that falls out of a room. */
export class Glow {
  mesh: THREE.Mesh;
  private data: Float32Array;
  private buffer: THREE.InstancedInterleavedBuffer;
  private n = 0;
  constructor(
    shared: Record<string, THREE.IUniform>,
    private max: number,
  ) {
    this.data = new Float32Array(max * WIDTH);
    this.buffer = new THREE.InstancedInterleavedBuffer(this.data, WIDTH).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedInterleavedBuffer;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    ["iAt", "iU", "iV", "iTone"].forEach((name, i) => g.setAttribute(name, new THREE.InterleavedBufferAttribute(this.buffer, 4, i * 4)));
    g.instanceCount = 0;
    this.mesh = new THREE.Mesh(
      g,
      // not `transparent`: it has to be drawn with the castle, before the sword clears the depth
      new THREE.ShaderMaterial({
        vertexShader: glowVertex,
        fragmentShader: glowFragment,
        uniforms: shared,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneFactor,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -5;
  }
  begin() {
    this.n = 0;
  }
  /** A quad around `at`, reaching `u` to its sides and `v` up and down. `own` means what the kind makes of it. */
  add(kind: number, at: THREE.Vector3, u: THREE.Vector3, v: THREE.Vector3, tone: THREE.Vector3, power: number, own = 0, seed = 0) {
    if (this.n >= this.max || power < 0.004) return;
    const a = this.data;
    const o = this.n++ * WIDTH;
    a[o] = at.x;
    a[o + 1] = at.y;
    a[o + 2] = at.z;
    a[o + 3] = kind;
    a[o + 4] = u.x;
    a[o + 5] = u.y;
    a[o + 6] = u.z;
    a[o + 7] = own;
    a[o + 8] = v.x;
    a[o + 9] = v.y;
    a[o + 10] = v.z;
    a[o + 11] = seed;
    a[o + 12] = tone.x * power;
    a[o + 13] = tone.y * power;
    a[o + 14] = tone.z * power;
    a[o + 15] = power;
  }
  end() {
    (this.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount = this.n;
    this.mesh.visible = this.n > 0;
    this.buffer.clearUpdateRanges();
    this.buffer.addUpdateRange(0, this.n * WIDTH);
    this.buffer.needsUpdate = true;
  }
  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
