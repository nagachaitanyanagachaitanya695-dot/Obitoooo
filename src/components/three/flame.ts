import * as THREE from "three";

/** Where the fire is and what colour it burns, so it can light the castle around it. */
export const flame = {
  at: new THREE.Vector3(0, 0, -0.6),
  tone: new THREE.Vector3(1, 0.3, 0.05),
  tone2: new THREE.Vector3(0.03, 0.2, 1),
  power: 0,
};
