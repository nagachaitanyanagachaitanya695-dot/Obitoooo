/**
 * Procedural "screenshots" for the Work flythrough. Each concept project gets a
 * mock website drawn onto a canvas, so no image assets are needed.
 * Replace with real screenshots later by loading textures instead.
 */

export const SCREEN_W = 1600;
export const SCREEN_H = 1000;

type Ctx = CanvasRenderingContext2D;

const INK = "#020103";
const BONE = "#efe9e4";
const BLOOD = "#ff2b3f";
const ASH = "#8b8187";

function fontFamily(varName: string, fallback: string) {
  if (typeof document === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  return v || fallback;
}

function chrome(c: Ctx, url: string, dark = true) {
  c.fillStyle = dark ? "#110a0c" : "#d9d2cc";
  c.fillRect(0, 0, SCREEN_W, 56);
  ["#ff5f57", "#febc2e", "#28c840"].forEach((col, i) => {
    c.fillStyle = col;
    c.beginPath();
    c.arc(34 + i * 26, 28, 8, 0, Math.PI * 2);
    c.fill();
  });
  c.fillStyle = dark ? "#1d1316" : "#c6beb7";
  roundRect(c, 520, 14, 560, 28, 14);
  c.fill();
  c.fillStyle = dark ? ASH : "#4a4044";
  c.font = `500 15px ${fontFamily("--font-geist-mono", "monospace")}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(url, 800, 29);
  c.textAlign = "left";
  c.textBaseline = "alphabetic";
}

function roundRect(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function nav(c: Ctx, logo: string, items: string[], color: string, display: string, mono: string) {
  c.fillStyle = color;
  c.font = `40px ${display}`;
  c.fillText(logo, 64, 130);
  c.font = `500 16px ${mono}`;
  let x = SCREEN_W - 64;
  c.textAlign = "right";
  for (const it of [...items].reverse()) {
    c.fillText(it.toUpperCase(), x, 124);
    x -= c.measureText(it.toUpperCase()).width + 44;
  }
  c.textAlign = "left";
}

/* 01 — Void Portal: WebGL experience landing */
function voidPortal(c: Ctx, display: string, mono: string) {
  c.fillStyle = INK;
  c.fillRect(0, 0, SCREEN_W, SCREEN_H);
  const cx = 1060, cy = 520;
  const g = c.createRadialGradient(cx, cy, 10, cx, cy, 460);
  g.addColorStop(0, "#000");
  g.addColorStop(0.18, "#000");
  g.addColorStop(0.2, "#ff3a30");
  g.addColorStop(0.45, "#7a0710");
  g.addColorStop(1, "rgba(2,1,3,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, SCREEN_W, SCREEN_H);
  // spiral arms
  c.strokeStyle = "rgba(255,40,40,0.55)";
  c.lineWidth = 3;
  for (let a = 0; a < 6; a++) {
    c.beginPath();
    for (let t = 0; t < 1; t += 0.01) {
      const r = 90 + t * 420;
      const ang = a * (Math.PI / 3) + Math.log(r) * 2.4;
      const x = cx + Math.cos(ang) * r, y = cy + Math.sin(ang) * r * 0.9;
      if (t === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
  }
  for (let i = 0; i < 260; i++) {
    const r = 100 + Math.random() * 520;
    const a = Math.random() * Math.PI * 2;
    c.fillStyle = `rgba(255,${120 + Math.random() * 100},${100 + Math.random() * 80},${Math.random() * 0.8})`;
    c.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.9, 2.5, 2.5);
  }
  nav(c, "VOID", ["Enter", "Lab", "About"], BONE, display, mono);
  c.fillStyle = BONE;
  c.font = `190px ${display}`;
  c.fillText("FALL", 64, 560);
  c.fillText("THROUGH", 64, 740);
  c.fillStyle = ASH;
  c.font = `500 18px ${mono}`;
  c.fillText("SCROLL TO ENTER THE PORTAL ↓", 70, 830);
  c.strokeStyle = BLOOD;
  c.lineWidth = 2;
  roundRect(c, 64, 880, 230, 60, 30);
  c.stroke();
  c.fillStyle = BLOOD;
  c.fillText("ENTER  →", 130, 917);
}

/* 02 — Ember Store: streetwear e-commerce */
function emberStore(c: Ctx, display: string, mono: string) {
  c.fillStyle = "#140b09";
  c.fillRect(0, 0, SCREEN_W, SCREEN_H);
  nav(c, "EMBER®", ["Shop", "Drops", "Cart (2)"], BONE, display, mono);
  c.fillStyle = "#ff5a1f";
  c.font = `150px ${display}`;
  c.fillText("NEW DROP", 64, 320);
  c.fillStyle = ASH;
  c.font = `500 18px ${mono}`;
  c.fillText("SS27 — HEAT COLLECTION · 14 PIECES", 70, 365);
  const cards = [
    { x: 64, col: "#ff5a1f", name: "Ash Hoodie", price: "$120" },
    { x: 576, col: BLOOD, name: "Cinder Tee", price: "$58" },
    { x: 1088, col: "#ffb02e", name: "Flare Cap", price: "$42" },
  ];
  for (const k of cards) {
    c.fillStyle = "#1f1210";
    roundRect(c, k.x, 410, 448, 430, 18);
    c.fill();
    const g = c.createRadialGradient(k.x + 224, 600, 10, k.x + 224, 600, 200);
    g.addColorStop(0, k.col);
    g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g;
    c.fillRect(k.x, 410, 448, 380);
    // garment silhouette
    c.fillStyle = "#0b0605";
    c.beginPath();
    c.moveTo(k.x + 150, 520);
    c.lineTo(k.x + 298, 520);
    c.lineTo(k.x + 350, 580);
    c.lineTo(k.x + 318, 610);
    c.lineTo(k.x + 300, 595);
    c.lineTo(k.x + 300, 720);
    c.lineTo(k.x + 148, 720);
    c.lineTo(k.x + 148, 595);
    c.lineTo(k.x + 130, 610);
    c.lineTo(k.x + 98, 580);
    c.closePath();
    c.fill();
    c.fillStyle = BONE;
    c.font = `500 20px ${mono}`;
    c.fillText(k.name.toUpperCase(), k.x + 24, 815);
    c.textAlign = "right";
    c.fillText(k.price, k.x + 424, 815);
    c.textAlign = "left";
  }
  c.fillStyle = "#ff5a1f";
  roundRect(c, 64, 890, 1472, 66, 33);
  c.fill();
  c.fillStyle = "#140b09";
  c.font = `28px ${display}`;
  c.textAlign = "center";
  c.fillText("ADD TO CART — FREE SHIPPING WORLDWIDE", 800, 933);
  c.textAlign = "left";
}

/* 03 — Nightfall: SaaS dashboard */
function nightfall(c: Ctx, display: string, mono: string) {
  c.fillStyle = "#09070b";
  c.fillRect(0, 0, SCREEN_W, SCREEN_H);
  c.fillStyle = "#100c12";
  c.fillRect(0, 56, 260, SCREEN_H);
  c.fillStyle = BONE;
  c.font = `34px ${display}`;
  c.fillText("NIGHTFALL", 36, 120);
  c.font = `500 16px ${mono}`;
  ["Overview", "Revenue", "Users", "Funnels", "Settings"].forEach((t, i) => {
    if (i === 0) {
      c.fillStyle = "rgba(255,43,63,0.14)";
      roundRect(c, 20, 165, 220, 44, 10);
      c.fill();
    }
    c.fillStyle = i === 0 ? BLOOD : ASH;
    c.fillText(t.toUpperCase(), 40, 194 + i * 56);
  });
  const kpis = [
    ["MRR", "$84.2K", "+12.4%"],
    ["ACTIVE USERS", "21,930", "+8.1%"],
    ["CHURN", "1.9%", "−0.6%"],
  ];
  kpis.forEach(([l, v, d], i) => {
    const x = 300 + i * 430;
    c.fillStyle = "#141017";
    roundRect(c, x, 96, 400, 170, 16);
    c.fill();
    c.fillStyle = ASH;
    c.font = `500 15px ${mono}`;
    c.fillText(l, x + 28, 140);
    c.fillStyle = BONE;
    c.font = `64px ${display}`;
    c.fillText(v, x + 28, 222);
    c.fillStyle = BLOOD;
    c.font = `500 16px ${mono}`;
    c.fillText(d, x + 290, 140);
  });
  // line chart
  c.fillStyle = "#141017";
  roundRect(c, 300, 296, 830, 660, 16);
  c.fill();
  c.strokeStyle = "rgba(255,255,255,0.06)";
  c.lineWidth = 1;
  for (let i = 0; i < 6; i++) {
    c.beginPath();
    c.moveTo(330, 400 + i * 95);
    c.lineTo(1100, 400 + i * 95);
    c.stroke();
  }
  const pts: [number, number][] = [];
  for (let i = 0; i <= 24; i++) {
    const x = 330 + (i / 24) * 770;
    const y = 860 - i * 17 - Math.sin(i * 0.9) * 40 - Math.sin(i * 2.3) * 18;
    pts.push([x, y]);
  }
  const grad = c.createLinearGradient(0, 400, 0, 920);
  grad.addColorStop(0, "rgba(255,43,63,0.35)");
  grad.addColorStop(1, "rgba(255,43,63,0)");
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.lineTo(1100, 930);
  c.lineTo(330, 930);
  c.closePath();
  c.fillStyle = grad;
  c.fill();
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.strokeStyle = BLOOD;
  c.lineWidth = 4;
  c.stroke();
  c.fillStyle = BONE;
  c.font = `500 16px ${mono}`;
  c.fillText("REVENUE — LAST 24 WEEKS", 330, 345);
  // bars
  c.fillStyle = "#141017";
  roundRect(c, 1160, 296, 400, 660, 16);
  c.fill();
  c.fillStyle = BONE;
  c.fillText("SIGNUPS BY CHANNEL", 1190, 345);
  [0.82, 0.55, 0.68, 0.3, 0.45].forEach((v, i) => {
    c.fillStyle = "#231a22";
    roundRect(c, 1190, 400 + i * 105, 340, 34, 8);
    c.fill();
    c.fillStyle = i === 0 ? BLOOD : "#8a1520";
    roundRect(c, 1190, 400 + i * 105, 340 * v, 34, 8);
    c.fill();
  });
}

/* 04 — Red Signal: brand identity */
function redSignal(c: Ctx, display: string, mono: string) {
  c.fillStyle = BLOOD;
  c.fillRect(0, 0, SCREEN_W, SCREEN_H);
  nav(c, "RS/", ["Identity", "Motion", "Type"], INK, display, mono);
  c.fillStyle = INK;
  c.font = `300px ${display}`;
  c.fillText("RED", 50, 470);
  c.fillText("SIGNAL", 50, 760);
  // logo marks grid
  for (let r = 0; r < 3; r++)
    for (let k = 0; k < 3; k++) {
      const x = 1150 + k * 140, y = 330 + r * 140;
      c.strokeStyle = INK;
      c.lineWidth = 6;
      c.beginPath();
      c.arc(x, y, 50, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = INK;
      c.beginPath();
      c.arc(x, y, 14 + ((r + k) % 3) * 9, 0, Math.PI * 2);
      c.fill();
    }
  c.fillStyle = INK;
  c.fillRect(64, 830, 1472, 4);
  c.font = `500 20px ${mono}`;
  c.fillText("BRAND SYSTEM V2.0 — LOGO · TYPE · MOTION RULES", 64, 890);
  c.textAlign = "right";
  c.fillText("2026 ©", 1536, 890);
  c.textAlign = "left";
}

const DRAW = [voidPortal, emberStore, nightfall, redSignal];
const URLS = ["voidportal.xyz", "ember.store/drops", "app.nightfall.io", "redsignal.studio/brand"];

export function drawScreen(canvas: HTMLCanvasElement, i: number) {
  const c = canvas.getContext("2d")!;
  const display = fontFamily("--font-anton", "Impact, sans-serif");
  const mono = fontFamily("--font-geist-mono", "monospace");
  c.save();
  c.translate(0, 56);
  c.scale(1, (SCREEN_H - 56) / SCREEN_H);
  DRAW[i % DRAW.length](c, display, mono);
  c.restore();
  chrome(c, URLS[i % URLS.length]);
}
