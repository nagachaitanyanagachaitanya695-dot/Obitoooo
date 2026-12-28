"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import EyeMark from "./EyeMark";
import DoorBoy from "./DoorBoy";
import DoorSky from "./DoorSky";
import { site } from "@/content/site";
import { appState, DOOR_MS, enter, INTRO_EVENT, READY_EVENT, SCENE_READY_EVENT, setIntro, shouldPlayIntro } from "@/lib/state";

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
    const q = gsap.utils.selector(el);
    const counter = { v: 0 };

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

    let sceneReady = appState.sceneReady;
    const onScene = () => (sceneReady = true);
    window.addEventListener(SCENE_READY_EVENT, onScene);

    let outro: gsap.core.Timeline | null = null;
    let raf = 0;

    const finish = () => {
      outro = gsap
        .timeline({ onComplete: () => setDone(true) })
        .to(counter, { v: 100, duration: 0.25, ease: "power2.out" })
        .to(q(".pl-center"), { scale: 1.5, opacity: 0, duration: 0.45, ease: "power3.in" }, "+=0.05")
        .to(q(".pl-line"), { scaleX: 1, duration: 0.35, ease: "power3.inOut" }, "<0.1")
        .add(announce)
        .to(q(".pl-top"), { yPercent: -100, duration: 0.9, ease: "expo.inOut" }, "<0.15")
        .to(q(".pl-bottom"), { yPercent: 100, duration: 0.9, ease: "expo.inOut" }, "<")
        .to(q(".pl-line"), { opacity: 0, duration: 0.5 }, "<0.35");
    };

    const intro = gsap.to(counter, {
      v: 90,
      duration: 0.9,
      ease: "power1.inOut",
      onComplete: () => {
        const start = performance.now();
        const wait = () => {
          if (sceneReady || performance.now() - start > 1200) finish();
          else {
            // keep the number moving while the 3D scene finishes loading
            counter.v = 90 + 9 * Math.min(1, (performance.now() - start) / 1200);
            raf = requestAnimationFrame(wait);
          }
        };
        wait();
      },
    });

    return () => {
      intro.kill();
      outro?.kill();
      cancelAnimationFrame(raf);
      window.removeEventListener(SCENE_READY_EVENT, onScene);
    };
  }, [inner]);

  if (done) return null;

  return (
    <div ref={root} className="fixed inset-0 z-[100]" aria-hidden={!door}>
      <div className="pl-top absolute inset-x-0 top-0 h-1/2 bg-ink" />
      <div className="pl-bottom absolute inset-x-0 bottom-0 h-1/2 bg-ink" />
      <div className="pl-line absolute inset-x-0 top-1/2 h-px -translate-y-1/2 scale-x-0 bg-blood shadow-[0_0_30px_4px_rgba(255,43,63,0.8)]" />

      {door && <DoorSky open={door === "open"} />}

      <div className="pl-center absolute inset-0 flex flex-col items-center justify-center gap-6">
        <div className={`relative transition-transform duration-700 ${door === "open" ? "scale-150" : door ? "scale-125" : ""}`}>
          {door === "closed" && <span aria-hidden className="door-ring absolute -inset-5 rounded-full border border-blood" />}
          {door && (
            <span aria-hidden className={`door-orbits transition-opacity duration-300 ${door === "open" ? "opacity-0" : ""}`}>
              <span className="door-orbit door-orbit-a" />
              <span className="door-orbit door-orbit-b" />
            </span>
          )}
          <EyeMark spin="fast" className="h-16 w-16 drop-shadow-[0_0_25px_rgba(255,43,63,0.7)]" />
        </div>
        {door && (
          <div className={`relative mt-6 text-center transition-opacity duration-300 ${door === "open" ? "opacity-0" : ""}`}>
            <DoorBoy className="door-boy-place" />
            <p className="door-text font-display text-[clamp(2rem,9vw,3.4rem)] uppercase leading-none tracking-[0.04em] text-bone">
              <span className="pointer-fine:hidden">Tap</span>
              <span className="hidden pointer-fine:inline">Click</span> to enter
            </p>
            <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.3em] text-bone/80">Best with sound</p>
          </div>
        )}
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
