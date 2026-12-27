"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useState } from "react";

const CinematicIntro = dynamic(() => import("@/components/CinematicIntro"), { ssr: false });

/** Only for visits that start on the home page: someone who came for one product shouldn't wait. */
export default function CinematicIntroLoader() {
  const pathname = usePathname();
  const [home] = useState(pathname === "/");
  return home ? <CinematicIntro /> : null;
}
