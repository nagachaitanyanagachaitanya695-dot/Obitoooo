/** Preview only: which 3D background to show. 0 is the current one. */
export const BG_EVENT = "knc:bg";
export const BG_NAMES = ["Now", "Liquid metal", "Silk light", "Hex wall"];

let bg: number | null = null;

export function currentBg() {
  if (bg === null) {
    const q = Number(new URLSearchParams(window.location.search).get("bg") ?? 1);
    bg = q >= 0 && q < BG_NAMES.length ? Math.floor(q) : 1;
  }
  return bg;
}

export function chooseBg(i: number) {
  bg = i;
  window.dispatchEvent(new Event(BG_EVENT));
}
