import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame, Easing, spring, useVideoConfig } from "remotion";

const F = 30;
const BLOOD = "#ff4a5a";
const EMBER = "#ff9a45";
const INK = "#000";
const TEXT = "#f6ece8";

const fontCss = `
@font-face{font-family:'AntonLocal';src:url('${staticFile("fonts/Anton-latin.woff2")}') format('woff2');}
@font-face{font-family:'InstrumentLocal';font-style:italic;src:url('${staticFile("fonts/InstrumentSerif-Italic-latin.woff2")}') format('woff2');}
`;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.2, 0.8, 0.2, 1);

/** Still image with a camera move across its own sequence duration. */
const Shot: React.FC<{
  src: string; dur: number;
  from: { s: number; x: number; y: number }; to: { s: number; x: number; y: number };
}> = ({ src, dur, from, to }) => {
  const f = useCurrentFrame();
  const t = interpolate(f, [0, dur], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const s = from.s + (to.s - from.s) * t;
  const x = from.x + (to.x - from.x) * t;
  const y = from.y + (to.y - from.y) * t;
  // beat shake on the first frames of every cut
  const shake = interpolate(f, [0, 6], [1, 0], clamp);
  const sx = Math.sin(f * 2.7) * 14 * shake;
  const sy = Math.cos(f * 3.1) * 14 * shake;
  return (
    <AbsoluteFill style={{ background: INK, overflow: "hidden" }}>
      <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover",
        transform: `translate(${x + sx}px, ${y + sy}px) scale(${s})` }} />
    </AbsoluteFill>
  );
};

const Flash: React.FC<{ strength?: number }> = ({ strength = 0.55 }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 7], [strength, 0], clamp);
  return <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 50%, ${BLOOD}, #8a0614 70%)`, opacity: o, mixBlendMode: "screen" }} />;
};

const TopScrim: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.7) 26%, rgba(0,0,0,0) 46%)" }} />
);

const Scrim: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.78) 22%, rgba(0,0,0,0) 48%)" }} />
);

/** Kinetic headline: words slam in on a stagger. Lines can be sans (Anton) or serif italic accent. */
type Line = { words: string[]; serif?: boolean; color?: string; size: number };
const Slam: React.FC<{ lines: Line[]; top: number; align?: "left" | "center"; stagger?: number; start?: number }> = ({ lines, top, align = "center", stagger = 5, start = 2 }) => {
  const f = useCurrentFrame();
  let n = 0;
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top, display: "flex", flexDirection: "column", alignItems: align === "center" ? "center" : "flex-start", gap: 6 }}>
      {lines.map((ln, li) => (
        <div key={li} style={{ display: "flex", flexWrap: "wrap", justifyContent: align === "center" ? "center" : "flex-start", gap: `0 ${ln.size * 0.22}px` }}>
          {ln.words.map((w, wi) => {
            const d = start + (n++) * stagger;
            const p = interpolate(f, [d, d + 7], [0, 1], { ...clamp, easing: ease });
            return (
              <span key={wi} style={{
                display: "inline-block",
                fontFamily: ln.serif ? "InstrumentLocal, serif" : "AntonLocal, Impact, sans-serif",
                fontStyle: ln.serif ? "italic" : "normal",
                fontSize: ln.size, lineHeight: 0.98,
                textTransform: ln.serif ? "none" : "uppercase",
                color: ln.color ?? TEXT,
                opacity: p,
                transform: `translateY(${(1 - p) * 60}px) scale(${1 + (1 - p) * 0.45})`,
                textShadow: `0 0 40px rgba(255,74,90,0.55), 0 6px 30px rgba(0,0,0,0.9)`,
                letterSpacing: ln.serif ? 0 : "0.01em",
              }}>{w}</span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

const Eye: React.FC<{ size: number }> = ({ size }) => {
  const f = useCurrentFrame();
  const rot = f * 1.4;
  const glow = 0.75 + 0.25 * Math.sin(f / 5);
  return (
    <svg viewBox="0 0 100 100" width={size} height={size}
      style={{ filter: `drop-shadow(0 0 ${60 * glow}px rgba(255,40,60,${0.8 * glow}))` }}>
      <defs>
        <radialGradient id="iris" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ff4a3a" /><stop offset="55%" stopColor="#e3101f" /><stop offset="100%" stopColor="#6e0710" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="47" fill="url(#iris)" />
      <circle cx="50" cy="50" r="47" fill="none" stroke="#020103" strokeWidth="4" />
      <g style={{ transformOrigin: "50px 50px", transform: `rotate(${rot}deg)` }}>
        <circle cx="50" cy="50" r="31" fill="none" stroke="#020103" strokeWidth="5" strokeDasharray="13 3.23" />
      </g>
      <circle cx="50" cy="50" r="40" fill="none" stroke="#020103" strokeWidth="2" strokeDasharray="1.5 5.48" opacity="0.85" />
      <circle cx="50" cy="50" r="20" fill="none" stroke="#020103" strokeWidth="1.5" />
      <circle cx="50" cy="50" r="10" fill="#020103" />
    </svg>
  );
};

const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const eyeIn = spring({ frame: f, fps, config: { damping: 14, mass: 0.8 } });
  const urlO = interpolate(f, [58, 74], [0, 1], clamp);
  const urlY = interpolate(f, [58, 74], [24, 0], { ...clamp, easing: ease });
  const push = interpolate(f, [0, 120], [1, 1.06], clamp);
  return (
    <AbsoluteFill style={{ background: INK }}>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 38%, rgba(227,16,31,0.40) 0%, rgba(0,0,0,0) 55%)" }} />
      <AbsoluteFill style={{ transform: `scale(${push})` }}>
        <div style={{ position: "absolute", top: 330, left: 0, right: 0, display: "flex", justifyContent: "center", transform: `scale(${0.5 + eyeIn * 0.5})`, opacity: eyeIn }}>
          <Eye size={470} />
        </div>
        <Slam top={900} start={14} stagger={6} lines={[
          { words: ["Cut", "through"], size: 150 },
          { words: ["the", "noise."], serif: true, color: EMBER, size: 150 },
        ]} />
        <div style={{ position: "absolute", top: 1290, left: 0, right: 0, textAlign: "center", opacity: urlO, transform: `translateY(${urlY}px)` }}>
          <div style={{ fontFamily: "AntonLocal, Impact, sans-serif", fontSize: 64, letterSpacing: "0.06em", color: BLOOD, textShadow: "0 0 30px rgba(255,74,90,0.6)" }}>DM @OBITO.DEV_404</div>
          <div style={{ marginTop: 14, fontFamily: "ui-monospace, Menlo, monospace", fontSize: 38, letterSpacing: "0.08em", color: TEXT, opacity: 0.9 }}>obito-dev.vercel.app</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

type Scene = { at: number; dur: number; node: React.ReactNode };

export const Ad: React.FC = () => {
  const S = (sec: number) => Math.round(sec * F);
  const scenes: Scene[] = [
    { at: 0, dur: 3, node: (<>
        <Shot src="stills/hero_idle.png" dur={S(3)} from={{ s: 1.04, x: 0, y: 0 }} to={{ s: 1.16, x: -10, y: -30 }} />
        <Scrim />
        <Slam top={1060} lines={[{ words: ["Most", "websites"], size: 150 }, { words: ["are", "forgettable."], serif: true, color: EMBER, size: 150 }]} />
      </>) },
    { at: 3, dur: 3.5, node: (<>
        <Shot src="stills/story_2.png" dur={S(3.5)} from={{ s: 1.18, x: 0, y: 40 }} to={{ s: 1.06, x: 0, y: -20 }} />
        <Scrim /><Flash />
        <Slam top={1190} stagger={9} lines={[{ words: ["Yours"], size: 170 }, { words: ["shouldn't", "be."], serif: true, color: EMBER, size: 170 }]} />
      </>) },
    { at: 6.5, dur: 1.8, node: (<>
        <Shot src="stills/hero_tilt_a.png" dur={S(1.8)} from={{ s: 1.14, x: 40, y: 0 }} to={{ s: 1.06, x: -30, y: -10 }} />
        <Scrim /><Flash />
        <Slam top={1100} lines={[{ words: ["3D."], size: 330 }]} />
      </>) },
    { at: 8.3, dur: 1.9, node: (<>
        <Shot src="stills/hero_pulse.png" dur={S(1.9)} from={{ s: 1.0, x: 0, y: 0 }} to={{ s: 1.2, x: 0, y: -20 }} />
        <Scrim /><Flash strength={0.8} />
        <Slam top={1130} lines={[{ words: ["Motion."], color: BLOOD, size: 280 }]} />
      </>) },
    { at: 10.2, dur: 1.8, node: (<>
        <Shot src="stills/story_5.png" dur={S(1.8)} from={{ s: 1.16, x: -30, y: 0 }} to={{ s: 1.04, x: 20, y: 0 }} />
        <TopScrim /><Flash />
        <Slam top={260} lines={[{ words: ["Built", "to", "be"], size: 170 }, { words: ["remembered."], serif: true, color: EMBER, size: 190 }]} stagger={4} />
      </>) },
    { at: 12, dur: 2, node: (<>
        <Shot src="stills/shop_added.png" dur={S(2)} from={{ s: 1.12, x: 0, y: 30 }} to={{ s: 1.0, x: 0, y: -10 }} />
        <Scrim /><Flash />
        <Slam top={1160} lines={[{ words: ["Store."], size: 280 }]} />
      </>) },
    { at: 14, dur: 2, node: (<>
        <Shot src="stills/contact.png" dur={S(2)} from={{ s: 1.08, x: 0, y: -190 }} to={{ s: 1.16, x: 0, y: -230 }} />
        <Scrim /><Flash />
        <Slam top={1150} stagger={7} lines={[{ words: ["Booking."], size: 190 }, { words: ["One", "scroll."], serif: true, color: EMBER, size: 175 }]} />
      </>) },
    { at: 16, dur: 4, node: <EndCard /> },
  ];
  return (
    <AbsoluteFill style={{ background: INK }}>
      <style>{fontCss}</style>
      {scenes.map((s, i) => (
        <Sequence key={i} from={S(s.at)} durationInFrames={S(s.dur)}>{s.node}</Sequence>
      ))}
      <Audio src={staticFile("music/track_20s.wav")} volume={0.9} />
    </AbsoluteFill>
  );
};
