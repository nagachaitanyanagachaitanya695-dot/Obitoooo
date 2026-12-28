"use client";

import { useSyncExternalStore } from "react";
import { appState, INTRO_EVENT, shouldPlayIntro } from "./state";

/**
 * KNC404's own sounds (made with code, see README): the boom under the intro, the castle's music and the sword.
 * Browsers allow sound only after a tap, and nobody likes a shop that starts to play by itself: it is silent
 * until somebody turns it on. Nothing but the short intro file is loaded before that.
 */
const FILES = { knc: "/sound/2/knc.mp3", castle: "/sound/2/castle.mp3", slash: "/sound/2/slash.mp3" };
type Name = keyof typeof FILES;
const KEY = "knc-sound";
/** The music file has a second more on both ends, so the jump back to its start can't be heard. */
const LOOP = { from: 1, to: 81 };
const VOLUME = 0.42;

let on = false;
let ctx: AudioContext | null = null;
let master: GainNode;
let music: GainNode;
let playing: AudioBufferSourceNode | null = null;
let intro: AudioBufferSourceNode | null = null;
/** Where the intro film is, in seconds. -1: it isn't running. */
let film = -1;
let quiet = false;
const listeners = new Set<() => void>();
const files = new Map<Name, Promise<ArrayBuffer>>();
const sounds = new Map<Name, Promise<AudioBuffer>>();

const get = (n: Name) => {
  if (!files.has(n)) files.set(n, fetch(FILES[n]).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(n)))));
  return files.get(n)!;
};
const sound = (n: Name) => {
  if (!sounds.has(n)) sounds.set(n, get(n).then((b) => ctx!.decodeAudioData(b.slice(0))));
  return sounds.get(n)!;
};
export const preloadIntro = () => void get("knc").catch(() => {});

function source(buffer: AudioBuffer, to: AudioNode) {
  const s = ctx!.createBufferSource();
  s.buffer = buffer;
  s.connect(to);
  return s;
}

async function playIntro() {
  if (!ctx || film < 0 || intro) return;
  const b = await sound("knc").catch(() => null);
  if (!b || film < 0 || !on || intro) return;
  intro = source(b, master);
  intro.start(0, Math.min(film, b.duration - 0.1));
}

async function playMusic() {
  if (!ctx || playing || film >= 0 || appState.intro === "playing" || (!appState.ready && shouldPlayIntro())) return; // the film comes first
  const b = await sound("castle").catch(() => null);
  if (!b || playing || !on || film >= 0) return;
  playing = source(b, music);
  playing.loop = true;
  playing.loopStart = LOOP.from;
  playing.loopEnd = LOOP.to;
  const t = ctx.currentTime;
  music.gain.cancelScheduledValues(t);
  music.gain.setValueAtTime(0.0001, t);
  music.gain.exponentialRampToValueAtTime(quiet ? 0.04 : VOLUME, t + 2.4);
  playing.start(0, LOOP.from);
}

/** The intro film tells where it is, so the sound can join at any moment of it. */
export function introAt(seconds: number) {
  const starts = film < 0 && seconds >= 0;
  film = seconds;
  if (starts && on) void playIntro();
  if (seconds < 0 && on) void playMusic();
}

function start() {
  const A = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!A) return false;
  if (!ctx) {
    ctx = new A();
    master = ctx.createGain();
    music = ctx.createGain();
    music.connect(master);
    master.connect(ctx.destination);
    document.addEventListener("visibilitychange", () => void (document.hidden || !on ? ctx?.suspend() : ctx?.resume()));
  }
  void ctx.resume();
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setTargetAtTime(1, ctx.currentTime, 0.05);
  void playIntro();
  void playMusic();
  void sound("slash").catch(() => {});
  return true;
}

/** Call it from a tap or a click: browsers don't allow it otherwise. */
export function setSound(next: boolean) {
  if (next && !start()) return;
  on = next;
  if (next) {
    void playIntro();
    void playMusic();
  } else if (ctx) {
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.06);
    window.setTimeout(() => !on && ctx?.suspend(), 400);
  }
  try {
    localStorage.setItem(KEY, next ? "1" : "0");
  } catch {}
  listeners.forEach((l) => l());
}

/** The sword. */
let last = 0;
export function strike() {
  if (!on || !ctx || ctx.state !== "running" || performance.now() - last < 140) return;
  last = performance.now();
  void sound("slash").then((b) => {
    const g = ctx!.createGain();
    g.gain.value = 0.5;
    g.connect(master);
    const s = source(b, g);
    s.playbackRate.value = 0.9 + Math.random() * 0.25;
    s.start();
  });
}

/** Makes room for a video with its own sound. */
export function hush(v: boolean) {
  quiet = v;
  if (ctx && playing) music.gain.setTargetAtTime(v ? 0.04 : VOLUME, ctx.currentTime, 0.25);
}

if (typeof window !== "undefined") {
  window.addEventListener(INTRO_EVENT, () => appState.intro === "done" && introAt(-1));
  // Who had the sound on last time gets it back with the first tap
  let before = false;
  try {
    before = localStorage.getItem(KEY) === "1";
  } catch {}
  if (before) {
    const again = (e: Event) => {
      window.removeEventListener("click", again);
      if (!on && !(e.target instanceof Element && e.target.closest("[data-sound]"))) setSound(true);
    };
    window.addEventListener("click", again);
  }
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const useSound = () =>
  useSyncExternalStore(
    subscribe,
    () => on,
    () => false,
  );
