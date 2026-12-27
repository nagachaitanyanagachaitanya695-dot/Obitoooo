import "server-only";
import { getCache } from "@vercel/functions";

/**
 * Answers that are good for a few seconds are kept, so a crowd doesn't ask the database the same
 * thing over and over.
 *
 *   KV_REST_API_URL, KV_REST_API_TOKEN      Redis. Vercel sets both when "Upstash for Redis" is connected
 *                                           to the project (UPSTASH_REDIS_REST_URL / _TOKEN work too).
 *
 * Without Redis it uses Vercel's own cache, and on your own computer plain memory. If the cache is
 * down, everything still works: it is only asked first, never relied on.
 */
const url = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
const token = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";
const hasRedis = () => !!url() && !!token();
export const cacheKind = () => (hasRedis() ? "redis" : process.env.VERCEL ? "vercel" : "memory");

async function redis<T>(commands: (string | number)[][]): Promise<T[] | null> {
  try {
    const res = await fetch(`${url().replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" },
      body: JSON.stringify(commands),
      cache: "no-store",
      signal: AbortSignal.timeout(900),
    });
    if (!res.ok) throw new Error(`answered ${res.status}`);
    return ((await res.json()) as { result: T }[]).map((r) => r.result);
  } catch (e) {
    console.error("redis:", (e as Error).message);
    return null;
  }
}

const store = {
  async get(key: string): Promise<unknown> {
    if (hasRedis()) {
      const hit = (await redis<string | null>([["GET", `knc:${key}`]]))?.[0];
      return hit ? JSON.parse(hit) : null;
    }
    return getCache({ namespace: "knc" }).get(key);
  },
  async set(key: string, value: unknown, seconds: number) {
    if (hasRedis()) await redis([["SET", `knc:${key}`, JSON.stringify(value), "EX", seconds]]);
    else await getCache({ namespace: "knc" }).set(key, value, { ttl: seconds });
  },
};

const asking = new Map<string, Promise<unknown>>();

/** The kept answer, or a fresh one from `load`. Requests that come while it loads wait for the same one. */
export async function cached<T>(key: string, seconds: number, load: () => Promise<T>, keep: (value: T) => boolean = () => true): Promise<T> {
  const running = asking.get(key);
  if (running) return running as Promise<T>;
  const job = (async () => {
    const hit = await store.get(key).catch(() => null);
    if (hit !== null && hit !== undefined) return hit as T;
    const value = await load();
    if (keep(value)) await store.set(key, value, seconds).catch(() => {});
    return value;
  })();
  asking.set(key, job);
  try {
    return await job;
  } finally {
    asking.delete(key);
  }
}

/** How often something happened in the last `seconds`, counted across all servers. Null when there is no Redis to count with. */
export async function countUp(key: string, seconds: number): Promise<number | null> {
  if (!hasRedis()) return null;
  const res = await redis<number>([["INCR", `knc:n:${key}`], ["EXPIRE", `knc:n:${key}`, seconds, "NX"]]);
  return res ? Number(res[0]) : null;
}
