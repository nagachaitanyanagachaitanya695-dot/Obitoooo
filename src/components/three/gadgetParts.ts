import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { partFragment, partVertex } from "./gadgetShaders";
import { LCD_H, LCD_W } from "./gadgetScreen";

type Look = {
  color?: string;
  metal?: number;
  rough?: number;
  glow?: string;
  glass?: boolean;
  map?: THREE.Texture;
  mapGlow?: number;
};

/** What a tap on the part does while the gadget is in one piece. */
export type Action = "next" | "spin" | "burst";

export type Part = {
  object: THREE.Group;
  materials: THREE.ShaderMaterial[];
  home: THREE.Vector3; // place inside the assembled gadget
  open: THREE.Vector3; // place in the exploded view
  radius: number;
  loose: number; // size while floating on its own
  press: boolean; // moves in when tapped
  action: Action;
};

/** Shared by all parts: overall brightness. */
export const level = { value: 0 };

const material = (o: Look) =>
  new THREE.ShaderMaterial({
    vertexShader: partVertex,
    fragmentShader: partFragment,
    defines: o.map ? { USE_PRINT: "" } : {},
    uniforms: {
      uColor: { value: new THREE.Color(o.color ?? "#ffffff") },
      uGlow: { value: new THREE.Color(o.glow ?? "#000000") },
      uMetal: { value: o.metal ?? 0 },
      uRough: { value: o.rough ?? 0.4 },
      uGlass: { value: o.glass ? 1 : 0 },
      uMapGlow: { value: o.mapGlow ?? 0 },
      uFlash: { value: 0 },
      uLevel: level,
      ...(o.map ? { uMap: { value: o.map } } : {}),
    },
    transparent: !!o.glass,
    depthWrite: !o.glass,
    side: o.glass ? THREE.DoubleSide : THREE.FrontSide,
  });

const box = (w: number, h: number, d: number, r = 0.03) => new RoundedBoxGeometry(w, h, d, 3, r);

function print(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const MONO = "ui-monospace, Menlo, Consolas, monospace";

/** Copper traces on black, routed at 45 degrees like a real board. */
const boardPrint = () =>
  print(512, 860, (x) => {
    x.fillStyle = "#12080a";
    x.fillRect(0, 0, 512, 860);
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    x.lineCap = "round";
    for (let i = 0; i < 74; i++) {
      let px = Math.round(rnd() * 32) * 16;
      let py = Math.round(rnd() * 54) * 16;
      x.strokeStyle = i % 5 ? "#8a4a1e" : "#d98236";
      x.lineWidth = i % 7 ? 4 : 7;
      x.beginPath();
      x.moveTo(px, py);
      const dots = [[px, py]];
      for (let k = 0; k < 4; k++) {
        const len = (1 + Math.floor(rnd() * 5)) * 16;
        const dir = Math.floor(rnd() * 8) * (Math.PI / 4);
        px += Math.round(Math.cos(dir)) * len;
        py += Math.round(Math.sin(dir)) * len;
        x.lineTo(px, py);
      }
      x.stroke();
      dots.push([px, py]);
      for (const [dx, dy] of dots) {
        x.fillStyle = "#e8a257";
        x.beginPath();
        x.arc(dx, dy, 8, 0, 7);
        x.fill();
        x.fillStyle = "#12080a";
        x.beginPath();
        x.arc(dx, dy, 3, 0, 7);
        x.fill();
      }
    }
  });

const label = (w: number, h: number, bg: string, lines: [string, number, string, number][]) =>
  print(w, h, (x) => {
    x.fillStyle = bg;
    x.fillRect(0, 0, w, h);
    for (const [text, size, color, y] of lines) {
      x.font = `800 ${size}px ${MONO}`;
      x.fillStyle = color;
      x.fillText(text, w * 0.09, y);
    }
  });

function roundRect(s: THREE.Shape | THREE.Path, cx: number, cy: number, w: number, h: number, r: number) {
  const x = cx - w / 2;
  const y = cy - h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
}

/** Clear front cover with openings for the screen and the buttons. */
function coverGeometry() {
  const s = new THREE.Shape();
  roundRect(s, 0, 0, 1.9, 3.1, 0.3);
  const window_ = new THREE.Path();
  roundRect(window_, 0, 0.72, 1.52, 1.16, 0.08);
  const pad = new THREE.Path();
  pad.absarc(-0.42, -0.62, 0.36, 0, Math.PI * 2, true);
  const a = new THREE.Path();
  a.absarc(0.62, -0.46, 0.185, 0, Math.PI * 2, true);
  const b = new THREE.Path();
  b.absarc(0.3, -0.82, 0.185, 0, Math.PI * 2, true);
  s.holes.push(window_, pad, a, b);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.035,
    bevelSegments: 3,
    curveSegments: 20,
  });
  g.translate(0, 0, -0.05);
  return g;
}

function padGeometry() {
  const s = new THREE.Shape();
  const a = 0.105;
  const b = 0.29;
  const p = [[-a, b], [a, b], [a, a], [b, a], [b, -a], [a, -a], [a, -b], [-a, -b], [-a, -a], [-b, -a], [-b, a], [-a, a]];
  p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3 });
  g.translate(0, 0, -0.05);
  return g;
}

export function buildGadget() {
  const lcd = document.createElement("canvas");
  lcd.width = LCD_W;
  lcd.height = LCD_H;
  const lcdTexture = new THREE.CanvasTexture(lcd);
  lcdTexture.colorSpace = THREE.SRGBColorSpace;
  lcdTexture.generateMipmaps = false;
  lcdTexture.minFilter = THREE.LinearFilter;

  const parts: Part[] = [];
  type V = [number, number, number];
  const add = (
    pieces: { g: THREE.BufferGeometry; look: Look; at?: V; turn?: V }[],
    o: { home: V; open: V; radius: number; loose?: number; press?: boolean; action?: Action },
  ) => {
    const object = new THREE.Group();
    const materials: THREE.ShaderMaterial[] = [];
    for (const p of pieces) {
      const m = material(p.look);
      const mesh = new THREE.Mesh(p.g, m);
      if (p.at) mesh.position.set(...p.at);
      if (p.turn) mesh.rotation.set(...p.turn);
      if (p.look.glass) mesh.renderOrder = 5;
      materials.push(m);
      object.add(mesh);
    }
    object.userData.part = parts.length;
    parts.push({
      object,
      materials,
      home: new THREE.Vector3(...o.home),
      open: new THREE.Vector3(...o.open),
      radius: o.radius,
      loose: o.loose ?? 1,
      press: !!o.press,
      action: o.action ?? "burst",
    });
  };

  const gun: Look = { color: "#2b2629", metal: 0.85, rough: 0.28 };
  const steel: Look = { color: "#c9c4c6", metal: 1, rough: 0.16 };
  const brass: Look = { color: "#d08a3a", metal: 1, rough: 0.2 };
  const black: Look = { color: "#0d0b0c", metal: 0.2, rough: 0.35 };
  const upright: V = [Math.PI / 2, 0, 0];

  // back half
  add(
    [
      { g: box(1.96, 3.16, 0.34, 0.15), look: gun },
      {
        g: new THREE.PlaneGeometry(1.3, 0.65),
        look: { map: label(520, 260, "#1a1517", [["404", 150, "#ff9a45", 150], ["MADE TO BE OPENED", 38, "#f5efe9", 220]]), rough: 0.6 },
        at: [0, 0.6, -0.172],
        turn: [0, Math.PI, 0],
      },
    ],
    { home: [0, 0, -0.17], open: [0, 0, -1.7], radius: 0.95, loose: 0.55 },
  );
  // battery
  add(
    [
      { g: box(1.25, 1.35, 0.2, 0.05), look: { color: "#ff7a1f", rough: 0.45 } },
      {
        g: new THREE.PlaneGeometry(1.1, 1.2),
        look: { map: label(440, 480, "#ff8a2b", [["+", 110, "#2a0d05", 110], ["3.7V", 104, "#2a0d05", 270], ["DO NOT BORE", 46, "#2a0d05", 400]]), rough: 0.5 },
        at: [0, 0, 0.102],
      },
    ],
    { home: [0, -0.6, -0.13], open: [0, -0.6, -1], radius: 0.7, loose: 0.75 },
  );
  // circuit board
  add(
    [
      { g: box(1.76, 2.96, 0.05, 0.02), look: { color: "#1b0d10", rough: 0.4 } },
      { g: new THREE.PlaneGeometry(1.72, 2.9), look: { map: boardPrint(), rough: 0.3, mapGlow: 0.12 }, at: [0, 0, 0.027] },
      { g: new THREE.PlaneGeometry(1.72, 2.9), look: { map: boardPrint(), rough: 0.3, mapGlow: 0.12 }, at: [0, 0, -0.027], turn: [0, Math.PI, 0] },
    ],
    { home: [0, 0, 0.04], open: [0, 0, -0.35], radius: 0.9, loose: 0.6 },
  );
  // main chip, with its legs
  add(
    [
      { g: box(0.5, 0.5, 0.1, 0.02), look: black },
      { g: box(0.6, 0.4, 0.03, 0.01), look: steel, at: [0, 0, -0.03] },
      { g: box(0.4, 0.6, 0.03, 0.01), look: steel, at: [0, 0, -0.03] },
      { g: new THREE.PlaneGeometry(0.42, 0.42), look: { map: label(256, 256, "#0d0b0c", [["404", 96, "#f5efe9", 130], ["CORE", 44, "#ff9a45", 196]]), mapGlow: 0.1 }, at: [0, 0, 0.052] },
    ],
    { home: [0.52, -1.22, 0.11], open: [0.52, -1.0, 0.25], radius: 0.36, loose: 1.05 },
  );
  // memory chip and radio can
  add([{ g: box(0.42, 0.24, 0.08, 0.015), look: black }, { g: box(0.36, 0.3, 0.03, 0.01), look: brass, at: [0, 0, -0.02] }], {
    home: [-0.55, -1.25, 0.1], open: [-0.55, -1.2, 0.3], radius: 0.26, loose: 1.1,
  });
  add([{ g: box(0.34, 0.34, 0.1, 0.03), look: steel }], { home: [-0.02, -1.25, 0.11], open: [0, -1.25, 0.15], radius: 0.24, loose: 1.1 });
  // screen
  add(
    [
      { g: box(1.6, 1.22, 0.09, 0.03), look: black },
      { g: new THREE.PlaneGeometry(1.5, 1.125), look: { map: lcdTexture, mapGlow: 0.85, rough: 0.1 }, at: [0, 0, 0.047] },
    ],
    { home: [0, 0.72, 0.14], open: [0, 0.72, 0.65], radius: 0.8, loose: 0.8, action: "next" },
  );
  // clear front
  add([{ g: coverGeometry(), look: { color: "#5a1a1e", glass: true, rough: 0.12 } }], {
    home: [0, 0, 0.22], open: [0, 0, 1.25], radius: 0.95, loose: 0.55,
  });
  // controls
  add([{ g: padGeometry(), look: { color: "#3a3437", metal: 0.3, rough: 0.35 } }], {
    home: [-0.42, -0.62, 0.25], open: [-0.42, -0.62, 1.85], radius: 0.33, loose: 1.05, press: true, action: "spin",
  });
  const button = () => new THREE.CylinderGeometry(0.145, 0.155, 0.16, 32);
  add([{ g: button(), look: { color: "#ff8a2b", glow: "#5a1f02", rough: 0.25 }, turn: upright }], {
    home: [0.62, -0.46, 0.26], open: [0.62, -0.46, 1.9], radius: 0.2, loose: 1.4, press: true, action: "next",
  });
  add([{ g: button(), look: { color: "#ff3048", glow: "#5a0410", rough: 0.25 }, turn: upright }], {
    home: [0.3, -0.82, 0.26], open: [0.3, -0.82, 1.9], radius: 0.2, loose: 1.4, press: true, action: "burst",
  });
  // antenna
  add(
    [
      { g: new THREE.CylinderGeometry(0.075, 0.095, 1.1, 24), look: black, at: [0, 0.3, 0] },
      { g: new THREE.CylinderGeometry(0.12, 0.12, 0.2, 24), look: brass, at: [0, -0.3, 0] },
      { g: new THREE.SphereGeometry(0.076, 20, 12), look: { color: "#ff3048", glow: "#c01020" }, at: [0, 0.85, 0] },
    ],
    { home: [0.62, 1.86, -0.12], open: [0.62, 2.75, -0.4], radius: 0.45, loose: 0.9 },
  );
  // side wheel
  add(
    [
      { g: new THREE.CylinderGeometry(0.24, 0.24, 0.13, 14), look: steel, turn: [Math.PI / 2, 0, 0] },
      { g: new THREE.CylinderGeometry(0.11, 0.11, 0.15, 24), look: brass, turn: [Math.PI / 2, 0, 0] },
    ],
    { home: [0.92, 0.35, -0.1], open: [1.75, 0.35, -0.1], radius: 0.25, loose: 1.1, action: "next" },
  );
  // screws
  for (const [x, y] of [[-0.78, 1.38], [0.78, 1.38], [-0.78, -1.38], [0.78, -1.38]]) {
    add(
      [
        { g: new THREE.CylinderGeometry(0.075, 0.075, 0.05, 20), look: steel, turn: upright },
        { g: new THREE.CylinderGeometry(0.035, 0.03, 0.26, 12), look: steel, at: [0, 0, -0.14], turn: upright },
        { g: new THREE.BoxGeometry(0.1, 0.018, 0.01), look: black, at: [0, 0, 0.024] },
      ],
      { home: [x, y, 0.3], open: [x, y, 2.3], radius: 0.14, loose: 1.5 },
    );
  }

  const dispose = () => {
    for (const p of parts) {
      p.object.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
      for (const m of p.materials) {
        (m.uniforms.uMap?.value as THREE.Texture | undefined)?.dispose();
        m.dispose();
      }
    }
  };
  return { parts, lcd, lcdTexture, dispose };
}
