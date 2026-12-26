/**
 * Versioned database migrations.
 *   npm run db:migrate   apply every new file in db/migrations, in order
 *   npm run db:status    show what has been applied
 *
 * Each file runs once, in a transaction, and is remembered in `schema_migrations` with a checksum.
 * Never edit a file that has been applied: add the next number instead.
 * Production deploys run this before building; if a migration fails, the old site stays live.
 */
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import pg from "pg";

const mode = process.argv[2] ?? "up";
const env = process.env;
const url = env.DATABASE_URL_UNPOOLED || env.POSTGRES_URL_NON_POOLING || env.DATABASE_URL || env.POSTGRES_URL;

if (!url) {
  console.log("migrations: no DATABASE_URL, nothing to do");
  process.exit(mode === "build" ? 0 : 1);
}
if (mode === "build" && env.VERCEL_ENV !== "production") {
  console.log("migrations: skipped (only production deploys change the database)");
  process.exit(0);
}

const dir = new URL("../db/migrations/", import.meta.url);
const files = (await readdir(dir)).filter((f) => /^\d{4}_.+\.sql$/.test(f)).sort();
const db = new pg.Client({ connectionString: url, connectionTimeoutMillis: 15_000 });
let failed = false;

try {
  await db.connect();
  await db.query("SELECT pg_advisory_lock(40401)"); // two deploys at once take turns
  await db.query("CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())");
  const done = new Map((await db.query("SELECT name, checksum, applied_at FROM schema_migrations")).rows.map((r) => [r.name, r]));

  for (const name of files) {
    const sql = await readFile(new URL(name, dir), "utf8");
    const checksum = createHash("sha256").update(sql).digest("hex");
    const prev = done.get(name);
    if (prev && prev.checksum !== checksum) throw new Error(`${name} was changed after it was applied. Undo that and add a new migration instead.`);
    if (mode === "status") {
      console.log(prev ? `applied ${prev.applied_at.toISOString()}  ${name}` : `PENDING                          ${name}`);
      continue;
    }
    if (prev) continue;
    await db.query("BEGIN");
    try {
      await db.query(sql);
      await db.query("INSERT INTO schema_migrations (name, checksum) VALUES ($1, $2)", [name, checksum]);
      await db.query("COMMIT");
      console.log("migrations: applied", name);
    } catch (e) {
      await db.query("ROLLBACK");
      throw new Error(`${name}: ${e.message}`);
    }
  }
  if (mode !== "status") console.log("migrations: database is up to date");
} catch (e) {
  console.error("migrations: FAILED.", e.message);
  failed = true;
} finally {
  await db.end().catch(() => {});
}
process.exit(failed ? 1 : 0);
