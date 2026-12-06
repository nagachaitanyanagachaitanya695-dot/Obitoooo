"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";

const BUDGETS = ["< $5k", "$5k–$15k", "$15k–$50k", "$50k+"];
const SERVICES = ["3D / WebGL", "Branding", "Product Design", "Web Dev"];

export default function ContactPage() {
  const [sent, setSent] = useState(false);
  const [service, setService] = useState<string | null>(null);
  const [budget, setBudget] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
  };

  return (
    <div className="mx-auto max-w-5xl px-5 pb-10 pt-36">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        <p className="text-sm font-medium text-cyan">Let&apos;s talk</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-6xl">
          Start a <span className="text-gradient">project</span>
        </h1>
        <p className="mt-5 max-w-xl text-lg text-muted">
          Tell us what you&apos;re building. We&apos;ll get back to you within one
          business day.
        </p>
      </motion.div>

      <div className="mt-12 grid gap-10 md:grid-cols-[1.4fr_1fr]">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="glass rounded-3xl p-7 sm:p-9"
        >
          <AnimatePresence mode="wait">
            {sent ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex min-h-80 flex-col items-center justify-center text-center"
              >
                <div className="grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-violet to-cyan text-2xl text-black">
                  ✓
                </div>
                <h2 className="mt-6 text-2xl font-semibold">Message sent!</h2>
                <p className="mt-2 max-w-sm text-muted">
                  Thanks for reaching out. This is a demo form — wire it to your
                  email or a service like Resend to receive real submissions.
                </p>
                <button
                  onClick={() => {
                    setSent(false);
                    setService(null);
                    setBudget(null);
                  }}
                  className="mt-6 rounded-full glass px-5 py-2 text-sm hover:border-violet"
                >
                  Send another
                </button>
              </motion.div>
            ) : (
              <motion.form
                key="form"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onSubmit={handleSubmit}
                className="space-y-6"
              >
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Name" name="name" placeholder="Jane Doe" required />
                  <Field label="Email" name="email" type="email" placeholder="jane@company.com" required />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-muted">What do you need?</label>
                  <div className="flex flex-wrap gap-2">
                    {SERVICES.map((s) => (
                      <Chip key={s} active={service === s} onClick={() => setService(s)}>
                        {s}
                      </Chip>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm text-muted">Budget</label>
                  <div className="flex flex-wrap gap-2">
                    {BUDGETS.map((b) => (
                      <Chip key={b} active={budget === b} onClick={() => setBudget(b)}>
                        {b}
                      </Chip>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm text-muted">Project details</label>
                  <textarea
                    name="message"
                    rows={4}
                    required
                    placeholder="Tell us about your idea, timeline, and goals…"
                    className="w-full resize-none rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm outline-none transition-colors placeholder:text-muted/60 focus:border-violet"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-full bg-gradient-to-r from-violet to-cyan py-3.5 text-sm font-semibold text-black transition-transform hover:scale-[1.01]"
                >
                  Send message →
                </button>
              </motion.form>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Side panel */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.18 }}
          className="space-y-6"
        >
          <InfoCard title="Email" value="hello@obitoooo.studio" href="mailto:hello@obitoooo.studio" />
          <InfoCard title="Based in" value="Remote · Everywhere" />
          <InfoCard
            title="Follow"
            value="@obitoooo"
            href="https://github.com/nagachaitanyanagachaitanya695-dot/Obitoooo"
          />
          <div className="glass rounded-3xl p-6">
            <p className="text-sm text-muted">
              Prefer a call? We&apos;ll send a scheduling link after your first message.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function Field({
  label,
  name,
  type = "text",
  placeholder,
  required,
}: {
  label: string;
  name: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm text-muted">{label}</label>
      <input
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
        className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm outline-none transition-colors placeholder:text-muted/60 focus:border-violet"
      />
    </div>
  );
}

function Chip({
  children,
  active,
  onClick,
}: {
  children: React.ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-4 py-2 text-sm transition-colors ${
        active
          ? "border-violet bg-violet/15 text-foreground"
          : "border-white/10 text-muted hover:border-white/30"
      }`}
    >
      {children}
    </button>
  );
}

function InfoCard({ title, value, href }: { title: string; value: string; href?: string }) {
  const inner = (
    <>
      <div className="text-xs uppercase tracking-wider text-muted">{title}</div>
      <div className="mt-1 text-lg font-medium">{value}</div>
    </>
  );
  if (href) {
    return (
      <a
        href={href}
        target={href.startsWith("http") ? "_blank" : undefined}
        rel="noreferrer"
        className="glass glow-hover block rounded-3xl p-6"
      >
        {inner}
      </a>
    );
  }
  return <div className="glass rounded-3xl p-6">{inner}</div>;
}
