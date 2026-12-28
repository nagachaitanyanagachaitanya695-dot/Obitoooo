"use client";

import { setSound, useSound } from "@/lib/sound";

const Bars = ({ on }: { on: boolean }) => (
  <span aria-hidden className={`sound-bars flex h-4 items-center gap-[3px] ${on ? "is-on" : ""}`}>
    <i />
    <i />
    <i />
    <i />
  </span>
);

/** Music on or off. */
export default function SoundButton({ className = "", label = false }: { className?: string; label?: boolean }) {
  const on = useSound();
  return (
    <button
      data-sound
      onClick={() => setSound(!on)}
      aria-pressed={on}
      aria-label="Music and sounds"
      className={`${label ? "flex min-h-11 items-center gap-3 font-mono text-sm uppercase tracking-[0.2em]" : "grid h-11 w-11 place-items-center rounded-full border border-bone/35 bg-[rgb(8_3_14/0.6)] text-bone transition-colors hover:border-bone"} ${className}`}
    >
      <Bars on={on} />
      {label && (on ? "Music on" : "Music off")}
    </button>
  );
}

/** While the site loads and during the intro: one tap and the film has its sound. */
export function TapForSound() {
  const on = useSound();
  return (
    <button
      data-sound
      onClick={() => !on && setSound(true)}
      tabIndex={on ? -1 : 0}
      className={`fixed inset-0 z-[310] flex cursor-pointer items-end justify-center pb-[13svh] transition-opacity duration-500 ${on ? "pointer-events-none opacity-0" : ""}`}
    >
      <span className="btn-glow flex items-center gap-3 rounded-full bg-black/70 px-6 py-3.5 font-mono text-xs font-medium uppercase tracking-[0.2em] text-bone">
        <Bars on />
        Tap for sound
      </span>
    </button>
  );
}
