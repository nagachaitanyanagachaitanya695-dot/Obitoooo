/**
 * Retry with exponential backoff and full jitter. Used by the browser and the server.
 * Waits get longer after each failure (300ms, 600ms, 1.2s…) and are randomised, so thousands of
 * clients that failed together don't all come back at the same moment and knock the server over again.
 */
export type RetryOptions = {
  /** Total attempts, including the first one. */
  tries?: number;
  /** First wait in ms; doubles after every failure. */
  base?: number;
  /** Longest single wait in ms. */
  cap?: number;
  shouldRetry?: (error: unknown) => boolean;
};

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export const backoff = (attempt: number, base = 300, cap = 5000) => {
  const ceiling = Math.min(cap, base * 2 ** attempt);
  return ceiling / 2 + Math.random() * (ceiling / 2);
};

export async function withRetry<T>(fn: (attempt: number) => Promise<T>, { tries = 3, base = 300, cap = 5000, shouldRetry = () => true }: RetryOptions = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn(attempt);
    } catch (error) {
      if (attempt >= tries - 1 || !shouldRetry(error)) throw error;
      await sleep(backoff(attempt, base, cap));
    }
  }
}

/**
 * For our own files that browsers keep for good (/castle, /door, /sound). While a new version of the site goes live,
 * a file can be "not found" for a second, and the browser would remember that answer just as long. So every further
 * try goes past the browser's memory and replaces what it holds.
 */
export function fetchFile(url: string, init: RequestInit = {}) {
  return withRetry(
    async (attempt) => {
      const res = await fetch(url, attempt ? { ...init, cache: "reload" } : init);
      if (!res.ok) throw new Error(`${url} ${res.status}`);
      return res;
    },
    { tries: 4, base: 600, shouldRetry: () => !init.signal?.aborted },
  );
}

/**
 * fetch() that retries dropped connections and "busy" answers. Only use it for requests that are safe
 * to repeat (reads, or writes that carry an idempotency key). A Retry-After longer than `cap` is not
 * worth waiting for, so that response is handed back as it is.
 */
export async function fetchWithRetry(url: string, init: () => RequestInit, { tries = 3, base = 300, cap = 5000, retryOn = [408, 429, 503] as number[] } = {}) {
  for (let attempt = 0; ; attempt++) {
    const last = attempt >= tries - 1;
    let wait = backoff(attempt, base, cap);
    try {
      const res = await fetch(url, init());
      if (last || !retryOn.includes(res.status)) return res;
      const after = Number(res.headers.get("retry-after"));
      if (res.status === 429 && !after) return res;
      if (after) {
        if (after * 1000 > cap) return res;
        wait = after * 1000 + Math.random() * base;
      }
    } catch (error) {
      if (last) throw error;
    }
    await sleep(wait);
  }
}
