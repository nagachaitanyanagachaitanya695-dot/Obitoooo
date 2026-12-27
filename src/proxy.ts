import { NextResponse, type NextRequest } from "next/server";

/**
 * The private console lives at a secret address (ADMIN_PATH). Any other address, including the
 * console's real route, gets the normal 404 page.
 * The matcher skips every public page and file, so visitors never pay for this.
 */
export function proxy(request: NextRequest) {
  const door = process.env.ADMIN_PATH;
  if (!door || request.nextUrl.pathname !== `/${door}`) {
    return request.nextUrl.pathname === "/control" ? NextResponse.rewrite(new URL("/not/found", request.url)) : NextResponse.next();
  }

  const nonce = btoa(crypto.randomUUID());
  const dev = process.env.NODE_ENV === "development";
  const csp = [
    "default-src 'none'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' ${dev ? "'unsafe-inline'" : `'nonce-${nonce}'`}`,
    "img-src 'self'",
    "font-src 'self'",
    "connect-src 'self'",
    "form-action 'self'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
  ].join("; ");

  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", csp);
  const res = NextResponse.rewrite(new URL("/control", request.url), { request: { headers } });
  res.headers.set("Content-Security-Policy", csp);
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.headers.set("Referrer-Policy", "no-referrer");
  return res;
}

export const config = {
  matcher: "/((?!_next|api|work|shop|store|services|md|privacy|terms|refunds)[^/.]+)",
};
