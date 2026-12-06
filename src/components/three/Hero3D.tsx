"use client";

import dynamic from "next/dynamic";

const Scene = dynamic(() => import("./Scene"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full w-full place-items-center">
      <div className="h-24 w-24 animate-pulse rounded-full bg-gradient-to-br from-violet to-magenta blur-2xl" />
    </div>
  ),
});

export default function Hero3D() {
  return (
    <div className="absolute inset-0 -z-0">
      <Scene />
    </div>
  );
}
