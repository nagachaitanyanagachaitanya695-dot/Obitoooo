import "server-only";
import { createHash } from "node:crypto";

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

/**
 * CSRF protection: a request that changes something must come from a page on this site.
 * Browsers set these headers themselves and other sites can't fake them.
 */
export function sameOrigin(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return false;
  const origin = request.headers.get("origin");
  if (!origin) return site === "same-origin";
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export const clientIp = (request: Request) => (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";

/** IP addresses are never stored as they are, only as a keyed fingerprint. */
export const fingerprint = (value: string) =>
  createHash("sha256").update(`${process.env.ADMIN_SESSION_SECRET ?? ""}:${value}`).digest("hex").slice(0, 32);

/** Best-effort limiter, one per server instance. */
export function limiter(max: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  const recent = (key: string, now: number) => (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  return {
    blocked: (key: string) => recent(key, Date.now()).length >= max,
    hit(key: string) {
      const now = Date.now();
      if (hits.size > 5000) for (const k of hits.keys()) if (!recent(k, now).length) hits.delete(k);
      hits.set(key, [...recent(key, now), now]);
    },
    clear: (key: string) => void hits.delete(key),
  };
}

/** Reads a small JSON body. Returns null if it is too big or not an object. */
export async function readJson(request: Request, maxBytes: number): Promise<Record<string, unknown> | null> {
  if (Number(request.headers.get("content-length") || 0) > maxBytes) return null;
  try {
    const text = await request.text();
    if (text.length > maxBytes) return null;
    const body = JSON.parse(text);
    return body && typeof body === "object" && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}
