import type { Metadata } from "next";
import Reveal from "@/components/ui/Reveal";
import MagneticButton from "@/components/ui/MagneticButton";
import { projects, stats } from "@/content/site";

export const metadata: Metadata = {
  title: "About",
  description:
    "Obitoooo is an immersive digital studio. Meet the team and explore the work.",
};

const values = [
  { title: "Craft over hype", desc: "We obsess over the details most people never notice — because they feel them anyway." },
  { title: "Performance first", desc: "Beautiful is only beautiful if it loads fast and runs smooth on every device." },
  { title: "Collaborate openly", desc: "No black boxes. You see the work evolve and shape it with us at every step." },
];

const team = [
  { name: "Kai Mercer", role: "Creative Director", g: "from-violet to-magenta" },
  { name: "Noor Haddad", role: "Lead Engineer", g: "from-cyan to-violet" },
  { name: "Rhea Vance", role: "3D Artist", g: "from-magenta to-ember" },
  { name: "Tomas Reyes", role: "Product Designer", g: "from-ember to-cyan" },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 pb-10 pt-36">
      <Reveal>
        <p className="text-sm font-medium text-cyan">About the studio</p>
        <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
          We&apos;re a small team with a <span className="text-gradient">big obsession</span> for motion.
        </h1>
      </Reveal>
      <Reveal delay={0.1}>
        <p className="mt-6 max-w-2xl text-lg text-muted">
          Obitoooo started with a simple belief: the web can feel as alive as the
          world around us. We bring together designers, engineers, and 3D artists
          to build experiences that are fast, accessible, and impossible to forget.
        </p>
      </Reveal>

      {/* Stats */}
      <div className="mt-14 grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map((s, i) => (
          <Reveal key={s.label} delay={i * 0.06}>
            <div className="rounded-2xl border border-white/10 p-5 text-center">
              <div className="text-2xl font-semibold text-gradient sm:text-3xl">{s.value}</div>
              <div className="mt-1 text-xs text-muted">{s.label}</div>
            </div>
          </Reveal>
        ))}
      </div>

      {/* Values */}
      <section className="mt-24">
        <Reveal>
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            What we <span className="text-gradient">believe</span>
          </h2>
        </Reveal>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {values.map((v, i) => (
            <Reveal key={v.title} delay={i * 0.08}>
              <div className="glass glow-hover h-full rounded-3xl p-7">
                <div className="mb-4 h-1 w-10 rounded-full bg-gradient-to-r from-violet to-cyan" />
                <h3 className="text-lg font-semibold">{v.title}</h3>
                <p className="mt-2 text-sm text-muted">{v.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Work grid */}
      <section className="mt-24">
        <Reveal>
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Selected <span className="text-gradient">work</span>
          </h2>
        </Reveal>
        <div className="mt-10 grid gap-6 sm:grid-cols-2">
          {projects.map((p, i) => (
            <Reveal key={p.slug} delay={i * 0.06}>
              <div className="glass glow-hover group overflow-hidden rounded-3xl">
                <div className={`relative h-48 bg-gradient-to-br ${p.gradient}`}>
                  <div className="absolute inset-0 flex items-center justify-center text-6xl font-bold text-white/90 transition-transform duration-500 group-hover:scale-110">
                    {p.title[0]}
                  </div>
                </div>
                <div className="p-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">{p.title}</h3>
                    <span className="text-xs text-muted">{p.year}</span>
                  </div>
                  <p className="mt-2 text-sm text-muted">{p.blurb}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Team */}
      <section className="mt-24">
        <Reveal>
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            The <span className="text-gradient">team</span>
          </h2>
        </Reveal>
        <div className="mt-10 grid grid-cols-2 gap-6 md:grid-cols-4">
          {team.map((m, i) => (
            <Reveal key={m.name} delay={i * 0.06}>
              <div className="text-center">
                <div className={`mx-auto grid h-28 w-28 place-items-center rounded-full bg-gradient-to-br ${m.g} text-3xl font-bold`}>
                  {m.name.split(" ").map((n) => n[0]).join("")}
                </div>
                <h3 className="mt-4 font-medium">{m.name}</h3>
                <p className="text-sm text-muted">{m.role}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mt-24">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] border border-white/10 p-10 text-center sm:p-14">
            <div className="absolute inset-0 -z-10 bg-gradient-to-br from-cyan/15 via-transparent to-magenta/15" />
            <h2 className="text-2xl font-semibold sm:text-4xl">Want to work with us?</h2>
            <div className="mt-7 flex justify-center">
              <MagneticButton href="/contact">Get in touch →</MagneticButton>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
