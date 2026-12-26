/** The gadget's little screen. Tapping it moves to the next program. */
export const LCD_W = 320;
export const LCD_H = 240;
export const PROGRAMS = 4;

const ORANGE = "#ff9a45";
const RED = "#ff4056";
const BONE = "#f5efe9";

const LINES = [
  "> scan --near me",
  "214 websites found",
  "213 boring",
  "> open the last one",
  "404: boring not found",
  "> _",
];

type Ball = { x: number; y: number; vx: number; vy: number; hits: number };
const ball: Ball = { x: 160, y: 90, vx: 92, vy: 74, hits: 0 };
let paddle = LCD_W / 2;

/** `aim` is the finger across the page, -1 to 1. `t` is seconds since this program opened. */
export function drawLcd(x: CanvasRenderingContext2D, program: number, t: number, dt: number, aim: number, energy: number) {
  x.fillStyle = "#0b0405";
  x.fillRect(0, 0, LCD_W, LCD_H);
  x.textBaseline = "alphabetic";
  const mono = (px: number) => (x.font = `700 ${px}px ui-monospace, Menlo, Consolas, monospace`);

  if (program === 0) {
    // terminal, typed out
    mono(19);
    let left = Math.floor((t % 9) * 17);
    LINES.forEach((l, i) => {
      if (left <= 0) return;
      x.fillStyle = l.startsWith("404") ? RED : l.startsWith(">") ? ORANGE : BONE;
      x.fillText(l.slice(0, left), 20, 66 + i * 29);
      left -= l.length + 5;
    });
  } else if (program === 1) {
    // a small game: keep the ball up, the bat follows the finger
    paddle += (LCD_W / 2 + aim * 150 - paddle) * Math.min(1, dt * 14);
    paddle = Math.max(36, Math.min(LCD_W - 36, paddle));
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    if (ball.x < 10 || ball.x > LCD_W - 10) {
      ball.vx = Math.abs(ball.vx) * (ball.x < 10 ? 1 : -1);
    }
    if (ball.y < 50) ball.vy = Math.abs(ball.vy);
    if (ball.y > 208 && ball.vy > 0) {
      if (Math.abs(ball.x - paddle) < 44) {
        ball.vy = -Math.abs(ball.vy) * 1.04;
        ball.vx += (ball.x - paddle) * 2.2;
        ball.hits++;
      } else if (ball.y > LCD_H) Object.assign(ball, { x: 160, y: 70, vx: 92, vy: 74, hits: 0 });
    }
    x.fillStyle = ORANGE;
    x.fillRect(paddle - 36, 214, 72, 9);
    x.fillStyle = BONE;
    x.fillRect(ball.x - 6, ball.y - 6, 12, 12);
    x.fillStyle = "rgba(255,154,69,.35)";
    mono(84);
    x.textAlign = "center";
    x.fillText(String(ball.hits), LCD_W / 2, 150);
    x.textAlign = "left";
  } else if (program === 2) {
    // radio signal: moving and tapping makes it jump
    for (let k = 0; k < 2; k++) {
      x.strokeStyle = k ? RED : ORANGE;
      x.lineWidth = k ? 2 : 4;
      x.beginPath();
      for (let i = 0; i <= LCD_W; i += 5) {
        const u = i / LCD_W - 0.5 - aim * 0.3;
        const a = (18 + energy * 60) * Math.exp(-u * u * 14);
        const y = 140 + Math.sin(i * 0.12 + t * (6 + k * 3)) * a + Math.sin(i * 0.31 - t * 9) * a * 0.4;
        if (i) x.lineTo(i, y);
        else x.moveTo(i, y);
      }
      x.stroke();
    }
  } else {
    // a website building itself
    const p = (t % 6) / 4;
    const box = (at: number, bx: number, by: number, w: number, h: number, c: string) => {
      const k = Math.min(1, Math.max(0, (p - at) * 6));
      x.fillStyle = c;
      x.fillRect(bx, by, w * (1 - Math.pow(1 - k, 3)), h);
    };
    box(0, 20, 52, 280, 12, "#3a2024");
    box(0.12, 20, 78, 170, 24, BONE);
    box(0.22, 20, 108, 120, 24, ORANGE);
    box(0.36, 20, 146, 74, 18, RED);
    box(0.46, 206, 78, 94, 86, "#7a2230");
    box(0.6, 20, 180, 86, 40, "#3a2024");
    box(0.68, 117, 180, 86, 40, "#3a2024");
    box(0.76, 214, 180, 86, 40, "#3a2024");
  }

  // status bar
  x.fillStyle = "#2a0d10";
  x.fillRect(0, 0, LCD_W, 34);
  mono(16);
  x.fillStyle = BONE;
  x.fillText(["TERMINAL", "CATCH", "SIGNAL", "BUILDER"][program], 20, 23);
  for (let i = 0; i < PROGRAMS; i++) {
    x.fillStyle = i === program ? ORANGE : "#5a3338";
    x.fillRect(236 + i * 18, 13, 10, 10);
  }
}
