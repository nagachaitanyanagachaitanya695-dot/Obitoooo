"use client";

import { useState } from "react";
import { BG_NAMES, chooseBg } from "@/lib/bg-preview";

/** Preview only: buttons to compare the 3D backgrounds. Not for the live site. */
export default function BgSwitcher() {
  const [on, setOn] = useState<number | null>(null);
  return (
    <div className="fixed inset-x-0 top-[74px] z-40 md:top-auto md:bottom-3 mx-auto flex w-fit max-w-[94vw] gap-1 rounded-full border border-bone/30 bg-black/90 p-1 text-xs">
      {BG_NAMES.map((name, i) => (
        <button
          key={name}
          type="button"
          onClick={() => {
            chooseBg(i);
            setOn(i);
          }}
          className={`min-h-10 rounded-full px-3 whitespace-nowrap ${on === i ? "bg-bone text-ink" : "text-bone"}`}
        >
          {i ? `${i}. ${name}` : name}
        </button>
      ))}
    </div>
  );
}
