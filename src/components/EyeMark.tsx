import type { CSSProperties } from "react";

/** Original "void eye" mark: red iris, segmented lens ring, tick dial, pupil. */
export default function EyeMark({
  className = "",
  style,
  spin = "slow",
}: {
  className?: string;
  style?: CSSProperties;
  spin?: "slow" | "fast" | "none";
}) {
  const spinClass = spin === "fast" ? "spin-fast" : spin === "slow" ? "spin-slow" : "";
  return (
    <svg viewBox="0 0 100 100" className={className} style={style} aria-hidden>
      <defs>
        <radialGradient id="eye-iris" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ff4a3a" />
          <stop offset="55%" stopColor="#e3101f" />
          <stop offset="100%" stopColor="#6e0710" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="47" fill="url(#eye-iris)" />
      <circle cx="50" cy="50" r="47" fill="none" stroke="#020103" strokeWidth="4" />
      <g className={spinClass} style={{ transformOrigin: "50px 50px" }}>
        <circle
          cx="50" cy="50" r="31" fill="none" stroke="#020103" strokeWidth="5"
          strokeDasharray="13 3.23"
        />
      </g>
      <circle
        cx="50" cy="50" r="40" fill="none" stroke="#020103" strokeWidth="2"
        strokeDasharray="1.5 5.48" opacity="0.85"
      />
      <circle cx="50" cy="50" r="20" fill="none" stroke="#020103" strokeWidth="1.5" />
      <circle cx="50" cy="50" r="10" fill="#020103" />
      <circle cx="44" cy="40" r="3.2" fill="#fff" opacity="0.85" />
    </svg>
  );
}
