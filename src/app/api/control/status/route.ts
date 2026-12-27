import { requireAdmin } from "@/lib/server/admin";
import { cacheKind } from "@/lib/server/cache";
import { dbConfigured, poolStats, primary, read, replicaCount } from "@/lib/server/db";
import { json } from "@/lib/server/guard";
import { emailProvider } from "@/lib/server/inbox";

export async function GET(request: Request) {
  const no = await requireAdmin(request);
  if (no) return no;
  const base = { cache: cacheKind(), email: emailProvider() ?? "off", replicas: replicaCount(), region: process.env.VERCEL_REGION ?? "local", version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local" };
  if (!dbConfigured()) return json({ ...base, db: "off" });
  try {
    const t = performance.now();
    await primary().query("SELECT 1");
    const ms = Math.round(performance.now() - t);
    const [counts, migrations, log] = await Promise.all([
      read<{ status: string; n: number }>("SELECT status, count(*)::int AS n FROM inquiries GROUP BY status"),
      read<{ name: string; applied_at: string }>("SELECT name, applied_at FROM schema_migrations ORDER BY name"),
      read<{ action: string; detail: string; at: string }>("SELECT action, detail, at FROM admin.audit_log ORDER BY id DESC LIMIT 20"),
    ]);
    return json({ ...base, db: "ok", ms, counts, migrations, log, pools: poolStats() });
  } catch (e) {
    console.error("console: status:", (e as Error).message);
    return json({ ...base, db: "down" });
  }
}
