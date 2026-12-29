"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { dive } from "@/lib/sound";
import { DOOR_MS, DOOR_SCRIPT } from "@/lib/state";

const AT = "/door/3";
export const doorPicture = {
  src: `${AT}/boy-1120.avif`,
  srcSet: [800, 1120, 1600].map((w) => `${AT}/boy-${w}.avif ${w}w`).join(", "),
  /** The same numbers as --w of .door-stage in globals.css. */
  sizes: "(min-aspect-ratio: 1/1) 68vh, min(100vw, 59vh)",
};
const layer = (file: string) => ({ backgroundImage: `url(${AT}/${file})` });
/** From the press until the eye is shut (.door.is-open in globals.css). */
const SHUT_MS = 860;

/**
 * The start of a first visit: the boy points at the red eye, and the eye is the button (a press anywhere counts).
 * Then it spins, the light on him goes out and the eye shuts. Browsers allow sound from that press on, so the intro
 * behind it can be loud. It is part of the page as the server sends it, so it stands there at the first paint; the
 * film of him, which starts with the very same picture, joins once it is `ready`.
 */
export default function Door({ ready, onOpen }: { ready: boolean; onOpen: () => void }) {
  const [open, setOpen] = useState(false);
  const [moving, setMoving] = useState(false);
  const [alive, setAlive] = useState(false);
  // While the site is being updated a file can be missing for a second, and browsers remember that: ask again by another name
  const [again, setAgain] = useState("");
  const missed = () => setAgain("?again");
  const picture = useRef<HTMLImageElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  const eye = useRef<HTMLSpanElement>(null);
  const gone = useRef(0);

  const go = (pressed: boolean) => {
    if (gone.current) return;
    if (pressed) dive();
    setOpen(true);
    gone.current = window.setTimeout(onOpen, SHUT_MS);
  };
  const latest = useRef(go);
  useEffect(() => {
    latest.current = go;
  });

  useEffect(() => {
    if (!ready) return;
    const first = requestAnimationFrame(() => {
      if (window.kncTap) latest.current(true); // pressed before anything could answer
      window.kncTap = 0;
      if (picture.current?.complete && !picture.current.naturalWidth) setAgain("?again");
      for (const file of ["eye.webp", "blades.svg", "shine.webp"]) Object.assign(new Image(), { onerror: () => setAgain("?again"), src: `${AT}/${file}` });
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

  /** The eye looks at the mouse. */
  const look = (e: PointerEvent) => {
    const el = eye.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left - r.width / 2;
    const y = e.clientY - r.top - r.height / 2;
    const far = Math.max(Math.hypot(x, y), r.width * 2);
    el.style.setProperty("--x", `${((x / far) * 6).toFixed(2)}%`);
    el.style.setProperty("--y", `${((y / far) * 6).toFixed(2)}%`);
  };

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: DOOR_SCRIPT }} />
      <div data-nosnippet className={`door absolute inset-0 overflow-hidden bg-black ${open ? "is-open" : ""}`}>
        <div className="door-stage">
          <div className="door-boy">
            <picture>
              <source type="image/avif" srcSet={again ? doorPicture.src + again : doorPicture.srcSet} sizes={doorPicture.sizes} />
              <img ref={picture} src={`${AT}/boy-1120.webp${again}`} alt="" width={1120} height={1424} fetchPriority="high" onError={missed} />
            </picture>
            {moving && (
              <video key={again} ref={film} className={alive ? "opacity-100" : "opacity-0"} muted loop playsInline autoPlay preload="auto" disablePictureInPicture aria-hidden tabIndex={-1} onPlaying={() => setAlive(true)}>
                <source src={`${AT}/boy.mp4${again}`} type='video/mp4; codecs="avc1.640028"' />
                <source src={`${AT}/boy.webm${again}`} type="video/webm" onError={missed} />
              </video>
            )}
          </div>
          <span ref={eye} className="door-eye">
            <i className="door-glow" />
            <i className="door-ring" />
            <i className="door-ring" />
            <span className="door-ball">
              <i style={layer("eye.webp" + again)} />
              <span className="door-look">
                <span className="door-kick">
                  <i className="door-blades" style={layer("blades.svg" + again)} />
                </span>
              </span>
              <i style={layer("shine.webp" + again)} />
            </span>
          </span>
          <p className="door-title font-display uppercase">
            Press
            <br />
            to enter
          </p>
          <p className="door-sound font-mono uppercase">Best with sound</p>
        </div>
        <button autoFocus aria-label="Enter the site" onPointerMove={look} onClick={() => go(true)} className="absolute inset-0 cursor-pointer outline-none" />
      </div>
    </>
  );
}
