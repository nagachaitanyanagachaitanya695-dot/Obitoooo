"use client";

import { fetchFile } from "./retry";
import { appState, INTRO_EVENT, shouldPlayIntro } from "./state";

/**
 * KNC404's own sounds (made with code, see README): the boom under the intro, the castle's music and the sword.
 * The music is loaded only once sound is allowed to play.
 */
const FILES = { knc: "/sound/2/knc.mp3", castle: "/sound/2/castle.mp3", slash: "/sound/2/slash.mp3", orb: "/sound/2/orb.mp3" };
type Name = keyof typeof FILES;
/** The music file has a second more on both ends, so the jump back to its start can't be heard. */
const LOOP = { from: 1, to: 81 };
const VOLUME = 0.42;

let ctx: AudioContext | null = null;
let master: GainNode;
let music: GainNode;
let playing: AudioBufferSourceNode | null = null;
let intro: AudioBufferSourceNode | null = null;
/** Where the intro film is, in seconds. -1: it isn't running. */
let film = -1;
let quiet = false;
const files = new Map<Name, Promise<ArrayBuffer>>();
const sounds = new Map<Name, Promise<AudioBuffer>>();

const get = (n: Name) => {
  if (!files.has(n)) files.set(n, fetchFile(FILES[n]).then((r) => r.arrayBuffer()));
  return files.get(n)!;
};
const sound = (n: Name) => {
  if (!sounds.has(n)) sounds.set(n, get(n).then((b) => ctx!.decodeAudioData(b.slice(0))));
  return sounds.get(n)!;
};
export function preloadIntro() {
  void get("knc").catch(() => {});
  void (ctx ? sound("orb") : get("orb")).catch(() => {});
}

/** The dive into the orb, with the tap that opens the door. */
export function dive() {
  if (ctx) void sound("orb").then((b) => source(b, master).start(), () => {});
}

function source(buffer: AudioBuffer, to: AudioNode) {
  const s = ctx!.createBufferSource();
  s.buffer = buffer;
  s.connect(to);
  return s;
}

async function playIntro() {
  if (ctx?.state !== "running" || film < 0 || intro) return;
  const b = await sound("knc").catch(() => null);
  if (!b || film < 0 || intro) return;
  intro = source(b, master);
  intro.start(0, Math.min(film, b.duration - 0.1));
}

async function playMusic() {
  if (ctx?.state !== "running" || playing || film >= 0 || appState.intro === "playing" || (!appState.ready && shouldPlayIntro())) return; // the film comes first
  const b = await sound("castle").catch(() => null);
  if (!b || playing || film >= 0) return;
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
  if (starts) void playIntro();
  if (seconds < 0) void playMusic();
}

/** The sword. */
let last = 0;
export function strike() {
  if (ctx?.state !== "running" || performance.now() - last < 140) return;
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

/**
 * It starts by itself where the browser allows that. Most phones don't before the first touch: then that touch
 * starts it, wherever it lands, and during the intro the sound joins at the right moment of the film.
 */
const TOUCHES = ["pointerup", "touchend", "click", "keydown"] as const;
function wake() {
  const A = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!A) return;
  if (!ctx) {
    ctx = window.kncAudio ??= new A(); // there already if the door was tapped very early
    master = ctx.createGain();
    music = ctx.createGain();
    music.connect(master);
    master.connect(ctx.destination);
    ctx.addEventListener("statechange", heard);
  }
  if (ctx.state === "running") heard();
  else void ctx.resume().catch(() => {});
}
function heard() {
  if (ctx?.state !== "running") return;
  TOUCHES.forEach((t) => window.removeEventListener(t, wake));
  void playIntro();
  void playMusic();
  void sound("slash").catch(() => {});
}

if (typeof window !== "undefined") {
  window.addEventListener(INTRO_EVENT, () => appState.intro === "done" && introAt(-1));
  TOUCHES.forEach((t) => window.addEventListener(t, wake, { passive: true }));
  // silent while the page is in the background
  document.addEventListener("visibilitychange", () => void (document.hidden ? ctx?.suspend() : ctx?.resume()));
  wake();
}
