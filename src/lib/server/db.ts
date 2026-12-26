import "server-only";
import { Pool, type PoolClient, type QueryResultRow } from "pg";
import { attachDatabasePool } from "@vercel/functions";
import { withRetry } from "@/lib/retry";

/**
 * Postgres, optional: with no DATABASE_URL the site works exactly as before.
 *
 *   DATABASE_URL            main database (use the provider's *pooled* URL)
 *   DATABASE_REPLICA_URLS   read replicas, comma separated. Reads go here, writes go to the main one.
 *   DB_POOL_MAX             connections per server instance (default 5)
 *
 * Connections are pooled and capped, so a crowd waits a moment in line instead of opening
 * thousands of connections and crashing the database.
 */
const primaryUrl = () => process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
const replicaUrls = () =>
  (process.env.DATABASE_REPLICA_URLS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

export const dbConfigured = () => primaryUrl() !== "";
export const replicaCount = () => replicaUrls().length;

const g = globalThis as typeof globalThis & { __kncPools?: Map<string, Pool> };
const pools = (g.__kncPools ??= new Map<string, Pool>());

function poolFor(url: string) {
  let pool = pools.get(url);
  if (!pool) {
    pool = new Pool({
      connectionString: url,
      max: Number(process.env.DB_POOL_MAX) || 5,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 5_000,
      query_timeout: 8_000,
      maxLifetimeSeconds: 600,
    });
    pool.on("error", (e) => console.error("idle database connection dropped:", e.message));
    attachDatabasePool(pool); // closes idle connections before Vercel suspends the instance
    pools.set(url, pool);
  }
  return pool;
}

export function primary() {
  const url = primaryUrl();
  if (!url) throw new Error("DATABASE_URL is not set");
  return poolFor(url);
}

/** A random read replica, or the main database when there are none. */
export function reader() {
  const urls = replicaUrls();
  return urls.length ? poolFor(urls[Math.floor(Math.random() * urls.length)]) : primary();
}

const TRANSIENT = new Set(["ECONNRESET", "ECONNREFUSED", "ETIMEDOUT", "EPIPE", "EAI_AGAIN", "53300", "57P01", "57P02", "57P03", "40001", "40P01"]);

/** Worth trying again: the database was busy, restarting or briefly unreachable. Bad SQL is not. */
export function isTransient(error: unknown) {
  const e = error as { code?: string; message?: string };
  return TRANSIENT.has(e?.code ?? "") || !!e?.code?.startsWith("08") || /connection terminated|timeout exceeded when trying to connect/i.test(e?.message ?? "");
}

/** Read query: replica first, main database if that replica is down. */
export async function read<T extends QueryResultRow>(text: string, values: unknown[] = []) {
  const res = await withRetry((attempt) => (attempt === 0 ? reader() : primary()).query<T>(text, values), { shouldRetry: isTransient });
  return res.rows;
}

/** Write query. It may run twice if the connection drops mid-way, so statements must be safe to repeat. */
export async function write<T extends QueryResultRow>(text: string, values: unknown[] = []) {
  return withRetry(() => primary().query<T>(text, values), { shouldRetry: isTransient });
}

/** Runs `fn` inside a transaction that cannot change anything and is always rolled back. */
export async function readOnly<T>(fn: (c: PoolClient) => Promise<T>, timeoutMs = 5000) {
  const client = await reader().connect();
  let broken: Error | undefined;
  try {
    await client.query("BEGIN TRANSACTION READ ONLY");
    await client.query(`SET LOCAL statement_timeout = ${Math.floor(timeoutMs)}`);
    return await fn(client);
  } finally {
    await client.query("ROLLBACK").catch((e: Error) => (broken = e));
    client.release(broken);
  }
}

export const poolStats = () => [...pools.values()].map((p) => ({ open: p.totalCount, idle: p.idleCount, waiting: p.waitingCount, max: p.options.max ?? 0 }));
