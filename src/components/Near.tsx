"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Virtual scrolling for heavy blocks: the content exists only while it is within about a screen of
 * the viewport, and is removed again once it is far away. Give it a fixed size so nothing jumps.
 */
export default function Near({ children, className = "", margin = "90% 0px" }: { children: React.ReactNode; className?: string; margin?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver((entries) => setNear(entries[entries.length - 1].isIntersecting), { rootMargin: margin });
    io.observe(box.current!);
    return () => io.disconnect();
  }, [margin]);
  return (
    <div ref={box} className={className}>
      {near && children}
    </div>
  );
}
