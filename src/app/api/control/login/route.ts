import { adminConfigured, audit, checkPassword, startSession } from "@/lib/server/admin";
import { dbConfigured, write } from "@/lib/server/db";
import { clientIp, fingerprint, json, limiter, readJson, sameOrigin } from "@/lib/server/guard";

const MAX_FAILS = 5;
const WINDOW_MIN = 15;
const perSource = limiter(MAX_FAILS, WINDOW_MIN * 60_000);
const overall = limiter(50, WINDOW_MIN * 60_000); // someone trying from many addresses

export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ error: "Request blocked." }, 403);
  if (!adminConfigured()) return json({ error: "The console isn't set up yet." }, 503);

  const source = fingerprint(clientIp(request));
  const wait = () => json({ error: `Too many tries. Wait ${WINDOW_MIN} minutes.` }, 429, { "Retry-After": String(WINDOW_MIN * 60) });
  if (perSource.blocked(source) || overall.blocked("*")) return wait();

  // The database count is shared by every server instance; without one, the in-memory count still applies.
  if (dbConfigured()) {
    const fails = await write<{ n: number }>(
      `SELECT count(*)::int AS n FROM admin.login_attempts WHERE source = $1 AND NOT ok AND at > now() - make_interval(mins => $2)`,
      [source, WINDOW_MIN],
    ).catch(() => null);
    if (fails && fails.rows[0].n >= MAX_FAILS) return wait();
  }

  const body = await readJson(request, 2000);
  const user = String(body?.user ?? "");
  const password = String(body?.password ?? "");
  const ok = password.length > 0 && password.length <= 200 && (await checkPassword(user, password));

  if (dbConfigured()) await write("INSERT INTO admin.login_attempts (source, ok) VALUES ($1, $2)", [source, ok]).catch(() => {});
  if (!ok) {
    perSource.hit(source);
    overall.hit("*");
    return json({ error: "Wrong ID or password." }, 401);
  }
  perSource.clear(source);
  await startSession();
  await audit("sign in");
  return json({ ok: true });
}
