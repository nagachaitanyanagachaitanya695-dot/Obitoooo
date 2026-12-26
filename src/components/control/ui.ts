export const input = "w-full rounded-xl border border-bone/25 bg-black px-4 py-3 text-base text-bone outline-none placeholder:text-bone/60 focus:border-bone";
export const button = "rounded-full border border-bone/30 px-5 py-2.5 text-sm text-bone transition-colors hover:border-bone disabled:opacity-50";

/** Calls a console API with the CSRF token attached. Throws an Error that is fine to show. */
export const makeApi =
  (csrf: string) =>
  async <T>(path: string, method = "GET", body?: unknown): Promise<T> => {
    const res = await fetch(`/api/control/${path}`, {
      method,
      headers: { "x-csrf-token": csrf, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    }).catch(() => {
      throw new Error("Couldn't reach the server.");
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) window.location.reload();
    if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
    return data as T;
  };
export type Api = ReturnType<typeof makeApi>;
