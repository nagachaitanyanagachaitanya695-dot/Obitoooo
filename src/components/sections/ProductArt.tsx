import EyeMark from "../EyeMark";

/** Generative cover art for shop items, pure CSS (no image files). */
export default function ProductArt({ i }: { i: number }) {
  const base = "absolute inset-0 overflow-hidden";
  switch (i % 6) {
    case 0:
      return (
        <div className={base} style={{ background: "#050305" }}>
          <div
            className="absolute inset-[-30%]"
            style={{
              background: "repeating-conic-gradient(from 0deg, #ff1e2d 0deg 5deg, #12030a 5deg 22deg)",
              maskImage: "radial-gradient(circle, black 18%, transparent 55%)",
              WebkitMaskImage: "radial-gradient(circle, black 18%, transparent 55%)",
              animation: "spin 18s linear infinite",
            }}
          />
          <div className="absolute left-1/2 top-1/2 h-[16%] w-[12%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-black shadow-[0_0_40px_10px_#000]" />
        </div>
      );
    case 1:
      return (
        <div className={base} style={{ background: "radial-gradient(80% 70% at 70% 40%, #3a0710, #050305 70%)" }}>
          <div className="absolute left-[-10%] top-[55%] h-[3px] w-[120%] origin-left -rotate-[24deg] bg-blood shadow-[0_0_20px_4px_rgba(255,30,45,0.7)]" style={{ animation: "slash-x 3.5s cubic-bezier(.7,0,.2,1) infinite" }} />
          <div className="absolute left-[10%] top-[18%] overflow-hidden font-display text-[2.6rem] uppercase leading-none text-bone">
            <div style={{ animation: "rise 3.5s cubic-bezier(.2,.8,.2,1) infinite" }}>一閃</div>
          </div>
          <div className="absolute bottom-[14%] right-[10%] font-serif text-3xl italic text-bone/80">katana</div>
        </div>
      );
    case 2:
      return (
        <div
          className={base}
          style={{
            background:
              "radial-gradient(35% 45% at 30% 45%, #ff5a1f, transparent 70%), radial-gradient(30% 40% at 72% 60%, #ff1e2d, transparent 70%), linear-gradient(transparent 0 calc(100% - 1px), rgb(255 255 255 / 0.06) 0) 0 0 / 100% 28px, linear-gradient(90deg, transparent 0 calc(100% - 1px), rgb(255 255 255 / 0.06) 0) 0 0 / 28px 100%, #120705",
          }}
        >
          <div className="absolute left-1/2 top-1/2 h-[42%] w-[30%] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-[#0b0605] shadow-[0_20px_60px_rgba(0,0,0,0.6)]" style={{ animation: "float-y 4s ease-in-out infinite" }} />
        </div>
      );
    case 3:
      return (
        <div className={`${base} flex items-end justify-center gap-[3%] px-[12%] pb-[14%]`} style={{ background: "radial-gradient(70% 60% at 70% 10%, #2a0710, #08040a)" }}>
          {[0.5, 0.8, 0.6, 0.95, 0.7, 0.85, 0.55].map((h, k) => (
            <div
              key={k}
              className="w-full origin-bottom rounded-t-sm"
              style={{ height: `${h * 70}%`, background: k % 3 === 1 ? "#efe9e4" : k % 2 ? "#9b0a14" : "#ff1e2d", animation: `bars ${2 + k * 0.3}s ease-in-out infinite` }}
            />
          ))}
        </div>
      );
    case 4:
      return (
        <div className={`${base} grid place-items-center`} style={{ background: "#07040a" }}>
          {[0, 1, 2, 3].map((k) => (
            <div
              key={k}
              className="absolute h-[60%] w-[45%] rounded-full border border-blood"
              style={{ animation: `pulse-ring 3.2s ${k * 0.8}s ease-out infinite`, opacity: 0 }}
            />
          ))}
          <div className="h-3 w-3 rounded-full bg-blood shadow-[0_0_20px_#ff1e2d]" />
        </div>
      );
    default:
      return (
        <div className={`${base} grid place-items-center`} style={{ background: "radial-gradient(circle, #3a0710, #050305 65%)" }}>
          <EyeMark spin="slow" className="h-[48%] w-[48%] drop-shadow-[0_0_40px_rgba(255,30,45,0.6)]" />
        </div>
      );
  }
}
