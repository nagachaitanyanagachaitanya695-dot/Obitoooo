import { cached, cacheKind } from "@/lib/server/cache";
import { dbConfigured, primary } from "@/lib/server/db";

/** For the uptime check (.github/workflows/uptime.yml). Cached for 15s so nobody can use it to hammer the database. */
export const dynamic = "force-dynamic";

export async function GET() {
  let db: "off" | "ok" | "down" = "off";
  if (dbConfigured()) {
    db = await cached(
      "health:db",
      20,
      () =>
        primary()
          .query("SELECT 1")
          .then(() => "ok" as const)
          .catch((e: Error) => (console.error("health: database down:", e.message), "down" as const)),
      (v) => v === "ok", // bad news is never kept
    );
  }
  const ok = db !== "down";
  return Response.json({ ok, db, cache: cacheKind() }, { status: ok ? 200 : 503, headers: { "Cache-Control": ok ? "public, max-age=0, s-maxage=15" : "no-store" } });
}
