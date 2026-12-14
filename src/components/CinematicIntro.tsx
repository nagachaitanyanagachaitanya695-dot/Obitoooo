"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const STORAGE_KEY = "knc-intro-played";

export default function CinematicIntro() {
  const [phase, setPhase] = useState<"idle" | "playing" | "exit" | "done">("idle");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef(0);
  const startRef = useRef(0);

  const skip = useCallback(() => {
    if (phase === "done") return;
    setPhase("exit");
  }, [phase]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (sessionStorage.getItem(STORAGE_KEY)) {
      setPhase("done");
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      sessionStorage.setItem(STORAGE_KEY, "1");
      setPhase("done");
      return;
    }
    setPhase("playing");
  }, []);

  useEffect(() => {
    if (phase === "exit") {
      sessionStorage.setItem(STORAGE_KEY, "1");
      const t = setTimeout(() => setPhase("done"), 900);
      return () => clearTimeout(t);
    }
  }, [phase]);

  useEffect(() => {
    if (phase !== "playing") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = window.innerWidth;
    let h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    const particles: { x: number; y: number; vx: number; vy: number; r: number; life: number; maxLife: number; color: string }[] = [];
    for (let i = 0; i < 120; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.3 + Math.random() * 1.5;
      particles.push({
        x: w / 2 + (Math.random() - 0.5) * 60,
        y: h / 2 + (Math.random() - 0.5) * 60,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: 1 + Math.random() * 2.5,
        life: 0,
        maxLife: 2000 + Math.random() * 3000,
        color: Math.random() > 0.6 ? "#ff2b3f" : Math.random() > 0.5 ? "#ff6060" : "#cc1428",
      });
    }

    startRef.current = performance.now();
    const TOTAL = 6000;

    const drawVortex = (cx: number, cy: number, t: number, intensity: number) => {
      const arms = 5;
      for (let a = 0; a < arms; a++) {
        const baseAngle = (a / arms) * Math.PI * 2 + t * 0.8;
        ctx.beginPath();
        for (let i = 0; i < 80; i++) {
          const frac = i / 80;
          const radius = frac * Math.min(w, h) * 0.35 * intensity;
          const angle = baseAngle + frac * 4 + Math.sin(frac * 3 + t) * 0.3;
          const px = cx + Math.cos(angle) * radius;
          const py = cy + Math.sin(angle) * radius;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = `rgba(255, 43, 63, ${(0.15 + Math.sin(t + a) * 0.05) * intensity})`;
        ctx.lineWidth = 2 + Math.sin(t * 2 + a) * 0.5;
        ctx.stroke();
      }
    };

    const drawKNC = (cx: number, cy: number, scale: number, opacity: number) => {
      if (opacity < 0.01) return;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      ctx.globalAlpha = opacity;

      ctx.font = "bold 120px 'Anton', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.letterSpacing = "0.15em";

      ctx.shadowColor = "#ff2b3f";
      ctx.shadowBlur = 40 + Math.sin(performance.now() * 0.003) * 10;
      ctx.fillStyle = "#e8e0d4";
      ctx.fillText("KNC", 0, 0);

      ctx.shadowBlur = 80;
      ctx.shadowColor = "#ff2b3f";
      ctx.fillStyle = "transparent";
      ctx.fillText("KNC", 0, 0);

      ctx.globalAlpha = opacity * 0.6;
      ctx.font = "300 18px 'Instrument Serif', serif";
      ctx.letterSpacing = "0.5em";
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#ff2b3f";
      ctx.fillText("CREATIVE TECHNOLOGY", 0, 85);

      ctx.restore();
    };

    const draw = () => {
      const now = performance.now();
      const elapsed = now - startRef.current;
      const progress = Math.min(elapsed / TOTAL, 1);
      const t = elapsed * 0.001;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;

      // Phase timings
      const vortexIn = smoothstep(0, 0.15, progress);
      const kncIn = smoothstep(0.2, 0.45, progress);
      const kncHold = 1 - smoothstep(0.75, 0.9, progress);
      const vortexCollapse = 1 - smoothstep(0.8, 1.0, progress);

      // Vortex
      drawVortex(cx, cy, t, vortexIn * vortexCollapse);

      // Particles
      for (const p of particles) {
        p.life += 16;
        if (p.life > p.maxLife) {
          p.life = 0;
          p.x = cx + (Math.random() - 0.5) * 60;
          p.y = cy + (Math.random() - 0.5) * 60;
        }
        const angle = Math.atan2(p.y - cy, p.x - cx);
        const dist = Math.hypot(p.x - cx, p.y - cy);
        // Spiral outward
        p.x += p.vx + Math.cos(angle + 1.2) * 0.4 * vortexIn;
        p.y += p.vy + Math.sin(angle + 1.2) * 0.4 * vortexIn;
        // Collapse inward at end
        if (progress > 0.8) {
          p.x += (cx - p.x) * 0.03;
          p.y += (cy - p.y) * 0.03;
        }
        const a = Math.min(1, (p.life / p.maxLife) * 3) * (1 - p.life / p.maxLife) * vortexIn;
        if (a < 0.01) continue;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (1 + dist * 0.001), 0, Math.PI * 2);
        ctx.fillStyle = p.color.replace(")", `, ${a})`).replace("rgb", "rgba").replace("#", "");
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Central glow
      const glowR = Math.min(w, h) * 0.15 * vortexIn;
      const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, glowR);
      grd.addColorStop(0, `rgba(255, 43, 63, ${0.3 * vortexIn * vortexCollapse})`);
      grd.addColorStop(0.5, `rgba(255, 43, 63, ${0.1 * vortexIn * vortexCollapse})`);
      grd.addColorStop(1, "rgba(255, 43, 63, 0)");
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, w, h);

      // KNC logo
      const logoScale = 0.6 + kncIn * 0.4;
      drawKNC(cx, cy - 20, logoScale, kncIn * kncHold);

      // Auto-exit when done
      if (progress >= 1) {
        setPhase("exit");
        return;
      }

      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);

    const handleResize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", handleResize);
    };
  }, [phase]);

  if (phase === "done") return null;

  return (
    <div
      className="fixed inset-0 z-[200] bg-black"
      style={{
        opacity: phase === "exit" ? 0 : 1,
        transition: "opacity 0.9s cubic-bezier(0.4, 0, 0.2, 1)",
        pointerEvents: phase === "exit" ? "none" : "auto",
      }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      {phase === "playing" && (
        <button
          onClick={skip}
          className="absolute bottom-8 right-8 z-10 rounded-full border border-bone/20 bg-black/60 px-5 py-2 font-mono text-xs uppercase tracking-[0.25em] text-bone/70 backdrop-blur transition-colors hover:border-blood hover:text-bone"
        >
          Skip Intro
        </button>
      )}
    </div>
  );
}

function smoothstep(a: number, b: number, t: number): number {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}
