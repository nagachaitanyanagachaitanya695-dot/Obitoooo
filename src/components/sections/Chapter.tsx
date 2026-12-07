import Scramble from "../Scramble";

/** Small "CH.0X / NAME" label used at the top of every chapter. */
export default function Chapter({ n, name, className = "" }: { n: number; name: string; className?: string }) {
  return (
    <div className={`flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.3em] text-ash ${className}`}>
      <span className="text-blood">CH.{String(n).padStart(2, "0")}</span>
      <span className="h-px w-8 bg-bone/25" />
      <Scramble>{name}</Scramble>
    </div>
  );
}
