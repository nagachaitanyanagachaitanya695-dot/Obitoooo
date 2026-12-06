import Link from "next/link";
import Hero3D from "@/components/three/Hero3D";
import Reveal from "@/components/ui/Reveal";
import MagneticButton from "@/components/ui/MagneticButton";
import { services, stats, process, projects, testimonials } from "@/content/site";

const MARQUEE = [
  "Next.js", "Three.js", "WebGL", "GLSL", "React", "TypeScript",
  "Framer Motion", "Vercel", "Figma", "Blender",
];

export default function Home() {
  return (
    <>
      {/* HERO */}
      <section className="relative flex min-h-screen items-center overflow-hidden">
        <Hero3D />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background/10 via-transparent to-background" />
        <div className="relative mx-auto w-full max-w-6xl px-5 pt-28">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full glass px-4 py-1.5 text-xs text-muted">
              <span className="h-2 w-2 animate-pulse rounded-full bg-cyan" />
              Immersive digital studio
            </span>
          </Reveal>
          <Reveal delay={0.08}>
            <h1 className="mt-6 max-w-3xl text-5xl font-semibold leading-[1.05] tracking-tight sm:text-7xl">
              We build the web
              <br />
              <span className="text-gradient">in three dimensions.</span>
            </h1>
          </Reveal>
          <Reveal delay={0.16}>
            <p className="mt-6 max-w-xl text-lg text-muted">
              Obitoooo is a creative studio crafting immersive 3D websites, bold
              brands, and products that move. Design, build, launch.
            </p>
          </Reveal>
          <Reveal delay={0.24}>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <MagneticButton href="/contact">Start a project →</MagneticButton>
              <MagneticButton href="/about" variant="ghost">
                See our work
              </MagneticButton>
            </div>
          </Reveal>
        </div>
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 text-xs tracking-widest text-muted">
          <span className="animate-pulse">SCROLL</span>
        </div>
      </section>

      {/* MARQUEE */}
      <section className="border-y border-white/10 py-6">
        <div className="marquee-track gap-10">
          {[...MARQUEE, ...MARQUEE].map((item, i) => (
            <span key={i} className="flex items-center gap-10 text-xl font-medium text-muted">
              {item} <span className="text-violet">✦</span>
            </span>
          ))}
        </div>
      </section>

      {/* STATS */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          {stats.map((s, i) => (
            <Reveal key={s.label} delay={i * 0.06}>
              <div className="glass glow-hover rounded-2xl p-6 text-center">
                <div className="text-3xl font-semibold text-gradient sm:text-4xl">{s.value}</div>
                <div className="mt-2 text-sm text-muted">{s.label}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* SERVICES */}
      <section id="services" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-20">
        <Reveal>
          <p className="text-sm font-medium text-cyan">What we do</p>
          <h2 className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight sm:text-5xl">
            A full-stack studio for <span className="text-gradient">ambitious brands</span>
          </h2>
        </Reveal>
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {services.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.08}>
              <div className="glass glow-hover group h-full rounded-3xl p-8">
                <div className="flex items-start justify-between">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/5 text-2xl text-gradient">
                    {s.icon}
                  </span>
                  <span className="text-5xl font-bold text-white/5 transition-colors group-hover:text-white/10">
                    0{i + 1}
                  </span>
                </div>
                <h3 className="mt-6 text-xl font-semibold">{s.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">{s.desc}</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {s.tags.map((t) => (
                    <span key={t} className="rounded-full border border-white/10 px-3 py-1 text-xs text-muted">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* FEATURED WORK */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <Reveal>
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-cyan">Selected work</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">
                Recent <span className="text-gradient">projects</span>
              </h2>
            </div>
            <Link href="/about" className="hidden text-sm text-muted hover:text-foreground sm:block">
              View all →
            </Link>
          </div>
        </Reveal>
        <div className="mt-12 grid gap-6 sm:grid-cols-2">
          {projects.map((p, i) => (
            <Reveal key={p.slug} delay={i * 0.06}>
              <div className="glass glow-hover group overflow-hidden rounded-3xl">
                <div className={`relative h-56 bg-gradient-to-br ${p.gradient}`}>
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.35),transparent_55%)]" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-6xl font-bold text-white/90 transition-transform duration-500 group-hover:scale-110">
                      {p.title[0]}
                    </span>
                  </div>
                  <span className="absolute left-4 top-4 rounded-full bg-black/40 px-3 py-1 text-xs text-white backdrop-blur">
                    {p.category}
                  </span>
                </div>
                <div className="flex items-center justify-between p-6">
                  <div>
                    <h3 className="text-lg font-semibold">{p.title}</h3>
                    <p className="mt-1 text-sm text-muted">{p.blurb}</p>
                  </div>
                  <span className="shrink-0 text-sm text-muted">{p.year}</span>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* PROCESS */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <Reveal>
          <p className="text-sm font-medium text-cyan">How we work</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">
            From idea to <span className="text-gradient">launch</span>
          </h2>
        </Reveal>
        <div className="mt-12 grid gap-6 md:grid-cols-4">
          {process.map((p, i) => (
            <Reveal key={p.step} delay={i * 0.08}>
              <div className="relative rounded-3xl border border-white/10 p-6">
                <div className="text-5xl font-bold text-gradient">{p.step}</div>
                <h3 className="mt-4 text-lg font-semibold">{p.title}</h3>
                <p className="mt-2 text-sm text-muted">{p.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <Reveal>
          <h2 className="text-center text-3xl font-semibold tracking-tight sm:text-5xl">
            Loved by <span className="text-gradient">teams</span>
          </h2>
        </Reveal>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {testimonials.map((t, i) => (
            <Reveal key={t.name} delay={i * 0.08}>
              <figure className="glass glow-hover flex h-full flex-col rounded-3xl p-7">
                <div className="text-3xl text-violet">“</div>
                <blockquote className="flex-1 text-sm leading-relaxed text-foreground/90">
                  {t.quote}
                </blockquote>
                <figcaption className="mt-6 flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-violet to-magenta text-sm font-semibold">
                    {t.name[0]}
                  </span>
                  <div>
                    <div className="text-sm font-medium">{t.name}</div>
                    <div className="text-xs text-muted">{t.role}</div>
                  </div>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] border border-white/10 p-10 text-center sm:p-16">
            <div className="absolute inset-0 -z-10 bg-gradient-to-br from-violet/20 via-transparent to-cyan/20" />
            <h2 className="mx-auto max-w-2xl text-3xl font-semibold tracking-tight sm:text-5xl">
              Got something <span className="text-gradient">wild</span> in mind?
            </h2>
            <p className="mx-auto mt-4 max-w-md text-muted">
              Let&apos;s turn it into an experience people remember. Tell us about your
              project.
            </p>
            <div className="mt-8 flex justify-center">
              <MagneticButton href="/contact">Start a project →</MagneticButton>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
