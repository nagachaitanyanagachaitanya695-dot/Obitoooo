"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { processSteps, services, site, stack } from "@/content/site";
import Chapter from "./Chapter";
import { channels } from "@/lib/contact";

type Line =
  | { kind: "cmd"; text: string }
  | { kind: "out"; text: string; tone?: "accent" | "dim" | "bone" }
  | { kind: "link"; text: string; href: string };

const PROMPT = "obito@void:~$";

/** Run a command and return its output lines. */
function run(raw: string): Line[] | "clear" {
  const input = raw.trim();
  const [cmd, ...args] = input.split(/\s+/);
  const arg = args.join(" ").replace(/^\.\//, "");
  switch (cmd?.toLowerCase()) {
    case "":
      return [];
    case "help":
      return [
        { kind: "out", text: "available commands:", tone: "dim" },
        { kind: "out", text: "  whoami            who's behind this" },
        { kind: "out", text: "  ls services       what I build" },
        { kind: "out", text: "  cat <service>     details, e.g. cat 3d-webgl" },
        { kind: "out", text: "  cat stack.txt     tools I use" },
        { kind: "out", text: "  ./process         how we'd work together" },
        { kind: "out", text: "  contact           whatsapp, instagram & email" },
        { kind: "out", text: "  ./hire-me         start a project" },
        { kind: "out", text: "  clear             wipe the screen" },
      ];
    case "whoami":
      return [
        { kind: "out", text: `${site.name} — ${site.role.toLowerCase()}.`, tone: "bone" },
        { kind: "out", text: "I design & build websites, web apps and 3D experiences" },
        { kind: "out", text: "that make people stop scrolling." },
      ];
    case "ls": {
      if (arg && !arg.startsWith("services")) return [{ kind: "out", text: `ls: ${arg}: no such directory`, tone: "dim" }];
      if (!arg)
        return [{ kind: "out", text: "services/   stack.txt   process   hire-me   contact", tone: "bone" }];
      return services.map((s) => ({ kind: "out", text: `${s.file}.md`, tone: "bone" }) as Line);
    }
    case "cat": {
      const name = arg.replace(/^services\//, "").replace(/\.md$/, "");
      if (name === "stack.txt" || name === "stack") return [{ kind: "out", text: stack.join(" · "), tone: "bone" }];
      const svc = services.find((s) => s.file === name);
      if (!svc) return [{ kind: "out", text: `cat: ${arg || "?"}: no such file. try: ls services`, tone: "dim" }];
      return [
        { kind: "out", text: `# ${svc.title}`, tone: "accent" },
        { kind: "out", text: svc.desc, tone: "bone" },
        { kind: "out", text: `tags: ${svc.tags.join(", ")}`, tone: "dim" },
      ];
    }
    case "process":
    case "./process":
      return [
        { kind: "out", text: processSteps.map((s, i) => `[${i + 1}] ${s}`).join("  →  "), tone: "bone" },
        { kind: "out", text: "clear scope, weekly updates, no disappearing acts.", tone: "dim" },
      ];
    case "hire-me":
    case "./hire-me":
    case "hire":
      return [
        { kind: "out", text: "opening a channel…", tone: "dim" },
        ...channels.map((c) => ({ kind: "link", text: `→ ${c.label.toLowerCase()} — ${c.line.toLowerCase()}`, href: c.href }) as Line),
      ];
    case "contact":
    case "cat contact":
      return [
        { kind: "out", text: "pick a channel:", tone: "dim" },
        ...channels.map((c) => ({ kind: "link", text: `→ ${c.label.toLowerCase()} — ${c.line.toLowerCase()}`, href: c.href }) as Line),
      ];
    case "sudo":
      return [{ kind: "out", text: "nice try. but you can hire me instead: ./hire-me", tone: "accent" }];
    case "clear":
      return "clear";
    default:
      return [{ kind: "out", text: `command not found: ${cmd}. type 'help'`, tone: "dim" }];
  }
}

const INTRO = ["whoami", "ls services", "cat stack.txt", "./process", "contact"];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function Terminal() {
  const root = useRef<HTMLElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [typing, setTyping] = useState("");
  const [busy, setBusy] = useState(false);
  const [value, setValue] = useState("");
  const token = useRef(0);
  const history = useRef<string[]>([]);
  const hIndex = useRef(-1);

  const exec = useCallback((cmd: string) => {
    const out = run(cmd);
    if (out === "clear") setLines([]);
    else setLines((l) => [...l, { kind: "cmd", text: cmd }, ...out]);
  }, []);

  /** Type a command out character by character, then run it. */
  const typeAndRun = useCallback(
    async (cmds: string[]) => {
      const my = ++token.current;
      setBusy(true);
      for (const cmd of cmds) {
        for (let i = 1; i <= cmd.length; i++) {
          if (token.current !== my) return;
          setTyping(cmd.slice(0, i));
          await sleep(28 + Math.random() * 45);
        }
        await sleep(220);
        if (token.current !== my) return;
        setTyping("");
        exec(cmd);
        await sleep(380);
      }
      setBusy(false);
    },
    [exec],
  );

  useEffect(() => {
    const el = root.current!;
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top 55%",
      once: true,
      onEnter: () => typeAndRun(INTRO),
    });
    const ctx = gsap.context(() => {
      gsap.from(".t-line", {
        yPercent: 110,
        duration: 1.3,
        ease: "expo.out",
        stagger: 0.08,
        scrollTrigger: { trigger: el, start: "top 88%" },
      });
      gsap.from(".t-window", {
        y: 80,
        opacity: 0,
        rotateX: 12,
        duration: 1.4,
        ease: "expo.out",
        scrollTrigger: { trigger: el, start: "top 70%" },
      });
    }, el);
    return () => {
      token.current++;
      st.kill();
      ctx.revert();
    };
  }, [typeAndRun]);

  useEffect(() => {
    const b = body.current;
    if (b) b.scrollTop = b.scrollHeight;
  }, [lines, typing]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const cmd = value;
    setValue("");
    if (cmd.trim()) history.current.unshift(cmd);
    hIndex.current = -1;
    exec(cmd);
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const h = history.current;
    if (e.key === "ArrowUp" && h.length) {
      e.preventDefault();
      hIndex.current = Math.min(h.length - 1, hIndex.current + 1);
      setValue(h[hIndex.current]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      hIndex.current = Math.max(-1, hIndex.current - 1);
      setValue(hIndex.current < 0 ? "" : h[hIndex.current]);
    }
  };

  const chip = (file: string) => {
    token.current++; // interrupt the intro if it's still typing
    setTyping("");
    typeAndRun([`cat services/${file}.md`]);
  };

  return (
    <section ref={root} id="terminal" className="relative px-5 py-32 sm:px-10 sm:py-40">
      <div className="grid items-start gap-14 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="lg:sticky lg:top-32">
          <Chapter n={12} name="Terminal" className="mb-8" />
          <h2 className="font-display text-[clamp(3.4rem,8.5vw,8.5rem)] uppercase leading-[0.88]">
            {["No sales", "pitch.", "Just run it."].map((l, i) => (
              <span key={l} className="block overflow-hidden">
                <span className={`t-line block ${i === 2 ? "text-outline-blood" : ""}`}>{l}</span>
              </span>
            ))}
          </h2>
          <p className="mt-8 max-w-sm text-bone/65">
            Everything I do lives in this terminal. Type <span className="font-mono text-blood">help</span>, or
            open a file:
          </p>
          <div className="mt-6 flex max-w-md flex-wrap gap-2">
            {services.map((s) => (
              <button
                key={s.file}
                onClick={() => chip(s.file)}
                data-cursor="RUN"
                className="rounded-full border border-bone/15 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.15em] text-bone/75 transition-colors hover:border-blood hover:bg-blood hover:text-ink"
              >
                {s.title}
              </button>
            ))}
          </div>
        </div>

        <div className="[perspective:1200px]">
          <div
            className="t-window overflow-hidden rounded-2xl border border-bone/10 bg-ink-2/85 shadow-[0_40px_120px_-30px_rgba(255,43,63,0.35)] backdrop-blur-md"
            onClick={() => inputRef.current?.focus({ preventScroll: true })}
          >
            <div className="flex items-center gap-2 border-b border-bone/10 px-4 py-3">
              <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
              <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
              <span className="h-3 w-3 rounded-full bg-[#28c840]" />
              <span className="ml-3 font-mono text-[11px] tracking-[0.15em] text-ash">obito@void — zsh</span>
            </div>
            <div
              ref={body}
              data-lenis-prevent
              className="h-[min(60svh,520px)] overflow-y-auto px-5 py-5 font-mono text-[13px] leading-7 sm:text-sm"
            >
              <div className="text-ash">Last login: today on ttys404 — type &apos;help&apos; to begin</div>
              {lines.map((l, i) =>
                l.kind === "cmd" ? (
                  <div key={i} className="mt-2">
                    <span className="text-blood">{PROMPT}</span> <span className="text-bone">{l.text}</span>
                  </div>
                ) : l.kind === "link" ? (
                  <a
                    key={i}
                    href={l.href}
                    target="_blank"
                    rel="noreferrer"
                    data-cursor="DM"
                    className="block text-blood underline decoration-blood/40 underline-offset-4 hover:decoration-blood"
                  >
                    {l.text}
                  </a>
                ) : (
                  <div
                    key={i}
                    className={`whitespace-pre-wrap ${
                      l.tone === "accent" ? "text-blood" : l.tone === "dim" ? "text-ash" : "text-bone/85"
                    }`}
                  >
                    {l.text}
                  </div>
                ),
              )}
              <form onSubmit={submit} className="mt-2 flex items-center gap-2">
                <span className="shrink-0 text-blood">{PROMPT}</span>
                {busy ? (
                  <span className="text-bone">
                    {typing}
                    <span className="ml-0.5 inline-block h-4 w-2 translate-y-0.5 animate-pulse bg-blood" />
                  </span>
                ) : (
                  <input
                    ref={inputRef}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    onKeyDown={onKey}
                    aria-label="Terminal command"
                    spellCheck={false}
                    autoCapitalize="off"
                    autoComplete="off"
                    placeholder="type 'help'"
                    className="min-w-0 flex-1 bg-transparent text-bone caret-blood outline-none placeholder:text-bone/25"
                  />
                )}
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
