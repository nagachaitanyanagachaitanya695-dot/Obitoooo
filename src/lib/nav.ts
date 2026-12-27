"use client";

import { useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";
import { scrollToTarget } from "./lenis";
import { openContact } from "./contact";

/**
 * One way to follow any internal link, from any page:
 *  - "/#section" or "#section": scroll there on the home page, or go home and then scroll
 *  - "#contact": open the contact picker (it lives in the layout, so it works everywhere)
 *  - "/path#section": the same on any other page
 *  - "/path": client-side navigation
 */
export function useGo() {
  const router = useRouter();
  const pathname = usePathname();
  return useCallback(
    (href: string) => {
      const i = href.indexOf("#");
      if (i === -1) {
        router.push(href);
        return;
      }
      const hash = href.slice(i);
      if (hash === "#contact-picker") {
        openContact();
        return;
      }
      const page = href.slice(0, i) || "/";
      if (pathname === page) {
        scrollToTarget(hash === "#top" ? 0 : hash);
        return;
      }
      router.push(hash === "#top" ? page : `${page}${hash}`);
    },
    [router, pathname],
  );
}

/** onClick handler factory for <a href> links that should use useGo (keeps real hrefs for no-JS and new tabs). */
export function linkHandler(go: (href: string) => void, href: string, after?: () => void) {
  return (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return; // let new-tab clicks through
    e.preventDefault();
    after?.();
    go(href);
  };
}
