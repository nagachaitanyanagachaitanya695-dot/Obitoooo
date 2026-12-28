"use client";

import { useEffect, useRef, useState } from "react";
import { dive } from "@/lib/sound";
import { DOOR_MS, DOOR_SCRIPT } from "@/lib/state";

const AT = "/door/2/boy";
export const doorPicture = {
  srcSet: [720, 1080, 1440].map((w) => `${AT}-${w}.avif ${w}w`).join(", "),
  sizes: "80vh",
};
/** What stands there until the picture has arrived. */
const TINY = "data:image/webp;base64,UklGRgIBAABXRUJQVlA4IPYAAACwBQCdASoUABcAPu1sq1EppaOiqAqpMB2JZQDO7YsYXfZ8jmwrcit3ys3X5IwWyao9VJ9Z5gAA/vDgc7bCxmIE/FgSUgl9p2FdPVKa3aOuN+MDXX6Eq7cQj6Rq4qSOXxptWyIvhUb9zwlsjYuOc97xzN/swu8j6ZDF1sKOn/yrtLgk0dJTaRBbEiPx05EYuxnC7GN7y9zNbZX0f+D+bC1VhA/juDazNrOHj7CGxt/mrfpgopzhrhymZbP/bR9t/lsu7F3N1fb197m8Rxx9Q3lFnd+5pFpQ4fY6XDZIpMbs/O4Gq/E8fEk3ZSCOH2kT3YRBuSvOAAA=";
/** How long the way into the orb takes (door-dive in globals.css). */
const DIVE_MS = 860;

/**
 * The start of a first visit: the boy with the orb, brought to life (a five-second film made from the picture itself).
 * A tap anywhere dives into the orb. Browsers allow sound from that tap on, so the intro behind it can be loud.
 * It is part of the page as the server sends it, so it stands there at the first paint; the film joins once it is `ready`.
 */
export default function Door({ ready, onOpen }: { ready: boolean; onOpen: () => void }) {
  const [open, setOpen] = useState(false);
  const [moving, setMoving] = useState(false);
  const [alive, setAlive] = useState(false);
  const film = useRef<HTMLVideoElement>(null);
  const gone = useRef(0);

  const go = (tapped: boolean) => {
    if (gone.current) return;
    if (tapped) dive();
    setOpen(true);
    gone.current = window.setTimeout(onOpen, DIVE_MS);
  };
  const latest = useRef(go);
  useEffect(() => {
    latest.current = go;
  });

  useEffect(() => {
    if (!ready) return;
    const first = requestAnimationFrame(() => {
      if (window.kncTap) latest.current(true); // tapped before anything could answer
      window.kncTap = 0;
      const line = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
      setMoving(!line?.saveData && !/2g/.test(line?.effectiveType ?? ""));
    });
    const t = window.setTimeout(() => latest.current(false), DOOR_MS); // nobody is locked out
    return () => {
      cancelAnimationFrame(first);
      clearTimeout(t);
    };
  }, [ready]);

  useEffect(() => {
    if (moving) film.current?.play().catch(() => {}); // then the picture stays: it is the same one
  }, [moving]);

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: DOOR_SCRIPT }} />
      <div data-nosnippet className={`door absolute inset-0 overflow-hidden bg-black ${open ? "is-open" : ""}`}>
        <div className="door-frame" style={{ backgroundImage: `url(${TINY})` }}>
          <div className="door-drift">
            <picture>
              <source type="image/avif" srcSet={doorPicture.srcSet} sizes={doorPicture.sizes} />
              <img src={`${AT}-1080.webp`} alt="" width={1080} height={1252} fetchPriority="high" />
            </picture>
            {moving && (
              <video ref={film} className={alive ? "opacity-100" : "opacity-0"} muted loop playsInline autoPlay preload="auto" disablePictureInPicture aria-hidden tabIndex={-1} onPlaying={() => setAlive(true)}>
                <source src={`${AT}.mp4`} type='video/mp4; codecs="avc1.640028"' />
                <source src={`${AT}.webm`} type="video/webm" />
              </video>
            )}
            <span className="door-orb">
              <i />
              <i />
            </span>
          </div>
        </div>
        <div className="door-shade" />
        <div className="door-words">
          <svg viewBox="0 0 24 24" className="door-finger" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M9.2 13.6V5.7a1.6 1.6 0 0 1 3.2 0v5.1l4.9 1a2.6 2.6 0 0 1 2.1 2.9l-.5 3.6a3.6 3.6 0 0 1-3.6 3.1h-2.6a4 4 0 0 1-3.1-1.5l-3.9-4.8a1.5 1.5 0 0 1 2.2-2z" />
          </svg>
          <p className="font-display text-[clamp(2.1rem,9.5vw,3.6rem)] uppercase leading-none tracking-[0.05em]">
            <span className="pointer-fine:hidden">Tap</span>
            <span className="hidden pointer-fine:inline">Click</span> to enter
          </p>
          <p className="mt-2.5 font-mono text-[11px] uppercase tracking-[0.3em] text-[#d9ceff]">Best with sound</p>
        </div>
        <button autoFocus aria-label="Enter the site" onClick={() => go(true)} className="absolute inset-0 cursor-pointer outline-none" />
      </div>
    </>
  );
}
