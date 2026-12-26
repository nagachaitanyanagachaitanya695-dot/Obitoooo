import "server-only";
import { createHmac, randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";
import { cookies } from "next/headers";
import { json, sameOrigin } from "./guard";
import { dbConfigured, write } from "./db";

/**
 * Sign-in for the private console. Everything secret lives in environment variables, never in the repo:
 *   ADMIN_PATH             the secret address, e.g. "my-hidden-door" → https://site/my-hidden-door
 *   ADMIN_USER             the ID
 *   ADMIN_PASSWORD_HASH    from `npm run admin:hash` (the password itself is not stored anywhere)
 *   ADMIN_SESSION_SECRET   32+ random characters. Change it to sign everyone out.
 */
export const COOKIE = "__Host-knc-console";
const HOURS = 8;

export const adminConfigured = () => Boolean(process.env.ADMIN_USER && process.env.ADMIN_PASSWORD_HASH && (process.env.ADMIN_SESSION_SECRET?.length ?? 0) >= 32);

const sign = (text: string) => createHmac("sha256", process.env.ADMIN_SESSION_SECRET!).update(text).digest("base64url");
const sha = (v: string) => createHash("sha256").update(v).digest();
const same = (a: string, b: string) => timingSafeEqual(sha(a), sha(b));

export async function checkPassword(user: string, password: string) {
  const [, n, r, p, salt, hash] = process.env.ADMIN_PASSWORD_HASH!.split(":");
  const expected = Buffer.from(hash, "base64url");
  const actual = await new Promise<Buffer>((ok, fail) =>
    scrypt(password, Buffer.from(salt, "base64url"), expected.length, { N: +n, r: +r, p: +p }, (e, key) => (e ? fail(e) : ok(key))),
  );
  const passwordOk = timingSafeEqual(actual, expected);
  return same(user, process.env.ADMIN_USER!) && passwordOk;
}

export async function startSession() {
  const body = `${Date.now() + HOURS * 3600_000}.${randomBytes(18).toString("base64url")}`;
  (await cookies()).set(COOKIE, `${body}.${sign(body)}`, { httpOnly: true, secure: true, sameSite: "strict", path: "/", maxAge: HOURS * 3600 });
}

export async function endSession() {
  (await cookies()).set(COOKIE, "", { httpOnly: true, secure: true, sameSite: "strict", path: "/", maxAge: 0 });
}

/** The signed-in session and its CSRF token, or null. */
export async function getSession() {
  if (!adminConfigured()) return null;
  const [expires, id, mac] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  if (!expires || !id || !mac || !same(mac, sign(`${expires}.${id}`)) || Number(expires) < Date.now()) return null;
  return { csrf: sign(`csrf.${id}`) };
}

/** Every console API starts with this. Returns a Response when the caller must be turned away. */
export async function requireAdmin(request: Request) {
  const session = await getSession();
  if (!session) return json({ error: "Please sign in again." }, 401);
  if (request.method !== "GET" && (!sameOrigin(request) || !same(request.headers.get("x-csrf-token") ?? "", session.csrf)))
    return json({ error: "Request blocked." }, 403);
  return null;
}

/** Notes who did what. Never stops the action itself. */
export async function audit(action: string, detail = "") {
  if (!dbConfigured()) return;
  await write("INSERT INTO admin.audit_log (action, detail) VALUES ($1, $2)", [action, detail.slice(0, 2000)]).catch((e) => console.error("audit log failed:", e.message));
}
