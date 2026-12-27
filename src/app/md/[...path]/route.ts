import { docs } from "@/lib/markdown";

/** Plain-text versions of the pages. Reached as /shop/flipper-zero.md (see `rewrites` in next.config.ts). */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(docs).map((k) => ({ path: k.split("/") }));
}

export async function GET(_: Request, { params }: RouteContext<"/md/[...path]">) {
  const doc = docs[(await params).path.join("/")];
  if (!doc) return new Response("Not found", { status: 404 });
  // The page itself is the one to show in search results
  return new Response(doc.text, { headers: { "Content-Type": "text/markdown; charset=utf-8", Link: `<${doc.canonical}>; rel="canonical"` } });
}
