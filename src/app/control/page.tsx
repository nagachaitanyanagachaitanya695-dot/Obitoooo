import type { Metadata } from "next";
import { adminConfigured, getSession } from "@/lib/server/admin";
import Console from "@/components/control/Console";
import Login from "@/components/control/Login";

export const metadata: Metadata = {
  title: "Console",
  description: null,
  openGraph: null,
  twitter: null,
  robots: { index: false, follow: false, nocache: true },
};

/** Reached only through the secret address (src/proxy.ts), and shows nothing until you sign in. */
export default async function Control() {
  const session = await getSession();
  return <main id="main">{session ? <Console csrf={session.csrf} /> : <Login ready={adminConfigured()} />}</main>;
}
