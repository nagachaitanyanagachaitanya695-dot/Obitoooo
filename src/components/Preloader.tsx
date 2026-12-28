"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import EyeMark from "./EyeMark";
import DoorScene from "./DoorScene";
import DoorSky from "./DoorSky";
import { site } from "@/content/site";
import { appState, DOOR_MS, enter, INTRO_EVENT, READY_EVENT, setIntro, shouldPlayIntro } from "@/lib/state";

export default function Preloader() {
  const root = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  // A visit that starts on an inner page opens at once, without this curtain
  const [inner] = useState(pathname !== "/");
  const [done, setDone] = useState(inner);
  const [door, setDoor] = useState<"" | "closed" | "open">("");

  useEffect(() => {
    if (inner && !appState.ready) {
      appState.ready = true;
      window.dispatchEvent(new Event(READY_EVENT));
      return;
    }
    const el = root.current;
    if (!el) return;
    if (appState.ready) {
      const id = requestAnimationFrame(() => setDone(true));
      return () => cancelAnimationFrame(id);
    }
    const announce = () => {
      appState.ready = true;
      window.dispatchEvent(new Event(READY_EVENT));
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      announce();
      const id = requestAnimationFrame(() => setDone(true));
      return () => cancelAnimationFrame(id);
    }

    // The cinematic intro covers the preloader, then hands over to the page when it ends.
    if (shouldPlayIntro()) {
      const onIntro = () => {
        setDone(true);
        if (appState.intro === "done") announce();
      };
      window.addEventListener(INTRO_EVENT, onIntro);
      // If the intro chunk never loads, don't hold the site hostage.
      const bail = setTimeout(() => appState.intro === "pending" && setIntro("done"), DOOR_MS + 6000);
      const shown = requestAnimationFrame(() => setDoor(appState.entered ? "open" : "closed"));
      return () => {
        cancelAnimationFrame(shown);
        clearTimeout(bail);
        window.removeEventListener(INTRO_EVENT, onIntro);
      };
    }

    // No intro to play (a second visit in this tab): open the site at once, with no loading screen.
    announce();
    const id = requestAnimationFrame(() => setDone(true));
    return () => cancelAnimationFrame(id);
  }, [inner]);

  if (done) return null;

  // The scene shows from the first frame (no loading screen) and stays after the tap,
  // until the film covers it.
  return (
    <div ref={root} className="fixed inset-0 z-[100] bg-ink" aria-hidden={!door}>
      <DoorScene open={door === "open"} />
      <DoorSky open={door === "open"} />

      <div className={`door-prompt transition-opacity duration-500 ${door === "closed" ? "opacity-100" : "opacity-0"}`}>
        <div className="door-eye relative mb-5 inline-block">
          <span aria-hidden className="door-ring absolute -inset-4 rounded-full border border-blood" />
          <EyeMark spin="fast" className="h-11 w-11 drop-shadow-[0_0_22px_rgba(255,43,63,0.8)]" />
        </div>
        <p className="door-text font-display text-[clamp(2.2rem,10vw,4rem)] uppercase leading-none tracking-[0.04em] text-bone drop-shadow-[0_2px_18px_rgba(0,0,0,0.9)]">
          <span className="pointer-fine:hidden">Tap</span>
          <span className="hidden pointer-fine:inline">Click</span> to enter
        </p>
      </div>

      {door === "closed" && (
        <button
          autoFocus
          aria-label="Enter the site"
          onClick={() => {
            enter();
            setDoor("open");
          }}
          className="absolute inset-0 cursor-pointer outline-none"
        />
      )}

      <div className="pointer-events-none absolute bottom-6 left-6 font-mono text-[11px] uppercase tracking-[0.3em] text-bone/75 sm:left-10">
        {site.domain}
      </div>
    </div>
  );
}
