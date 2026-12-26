"use client";

import { useEffect, useId, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { packages } from "@/content/site";
import { inquiryBudgets, inquiryServices } from "@/content/studio";
import { money } from "@/lib/cart";
import { LIMITS, inquiryWhatsAppLink, todayISO, validateInquiry, type Inquiry, type InquiryErrors } from "@/lib/inquiry";
import { onBooking } from "@/lib/booking";
import { fetchWithRetry } from "@/lib/retry";
import type { InquiryMode } from "@/lib/server/inbox";
import Chapter from "./Chapter";

type Status = "idle" | "sending" | "sent" | "error";

const field =
  "w-full rounded-2xl border bg-ink/60 px-4 py-3.5 text-bone outline-none transition-colors placeholder:text-bone/65 focus:border-blood aria-[invalid=true]:border-blood/80";

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block font-mono text-[11px] uppercase tracking-[0.2em] text-ash">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-err`} className="mt-2 text-sm text-blood" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-2 text-xs text-bone/80">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const EMPTY: Inquiry = { name: "", email: "", whatsapp: "", service: "", budget: "", description: "", deadline: "", pkg: "", website: "" };

export default function Booking({ mode }: { mode: InquiryMode }) {
  const root = useRef<HTMLElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const uid = useId();
  const id = (k: string) => `${uid}-${k}`;

  const [v, setV] = useState<Inquiry>(EMPTY);
  const [flexible, setFlexible] = useState(false);
  const [errors, setErrors] = useState<InquiryErrors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const online = mode === "online";
  // One key per message: however often it is retried, it is delivered once
  const sent = useRef({ body: "", key: "" });
  const [minDate, setMinDate] = useState("");

  const set = <K extends keyof Inquiry>(k: K, val: Inquiry[K]) => {
    setV((s) => ({ ...s, [k]: val }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  useEffect(() => setMinDate(todayISO()), []);

  // Other sections (services, pricing, ads) can prefill the form
  useEffect(
    () =>
      onBooking((d) => {
        setV((s) => ({
          ...s,
          service: d.service ?? s.service,
          pkg: d.pkg ?? s.pkg,
          description: d.note && !s.description.includes(d.note) ? `${d.note}\n${s.description}`.trim() : s.description,
        }));
        setStatus("idle");
      }),
    [],
  );

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".b-line", { yPercent: 110, duration: 1.3, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: root.current, start: "top 88%" } });
      gsap.from(".b-form", { y: 80, opacity: 0, duration: 1.3, ease: "expo.out", scrollTrigger: { trigger: ".b-form", start: "top 88%" } });
    }, root);
    return () => ctx.revert();
  }, []);

  const payload = (): Inquiry => ({ ...v, deadline: flexible ? "flexible" : v.deadline });

  const focusFirstError = (errs: InquiryErrors) => {
    const order: (keyof Inquiry)[] = ["name", "email", "whatsapp", "service", "budget", "deadline", "description"];
    const first = order.find((k) => errs[k]);
    if (first) form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  };

  const check = () => {
    const r = validateInquiry(payload());
    setErrors(r.errors);
    if (!r.ok) focusFirstError(r.errors);
    return r;
  };

  /** Sends the inquiry. A dropped connection or a busy server is retried, waiting longer each time. */
  const post = (keepalive = false) => {
    const body = JSON.stringify(payload());
    if (sent.current.body !== body) sent.current = { body, key: crypto.randomUUID() };
    const withKey = JSON.stringify({ ...payload(), key: sent.current.key });
    return fetchWithRetry("/api/inquiry", () => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: withKey, keepalive }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === "sending") return;
    const r = check();
    if (!r.ok) return;
    if (!online) {
      window.open(inquiryWhatsAppLink(r.data), "_blank", "noopener");
      if (mode === "saved") post(true).catch(() => {}); // a copy, in case the WhatsApp message is never sent
      return;
    }
    setStatus("sending");
    setMessage("");
    try {
      const res = await post();
      const d = await res.json().catch(() => ({}));
      if (res.ok && d.ok) {
        setStatus("sent");
        return;
      }
      if (d.fields) {
        setErrors(d.fields);
        focusFirstError(d.fields);
      }
      setStatus("error");
      setMessage(d.error || "Something went wrong. Your message was not sent.");
    } catch {
      setStatus("error");
      setMessage("Couldn't reach the server. Check your connection and try again, or use WhatsApp.");
    }
  };

  const describedBy = (k: keyof Inquiry, hint?: boolean) => (errors[k] ? `${id(k)}-err` : hint ? `${id(k)}-hint` : undefined);
  const chosenPkg = packages.find((p) => p.id === v.pkg);

  return (
    <section ref={root} id="book" className="relative px-5 py-32 sm:px-10 sm:py-40" aria-labelledby="book-title">
      <Chapter n={10} name="Start a project" className="mb-8" />
      <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
        <h2 id="book-title" className="leading-[0.9]">
          <span className="block overflow-hidden">
            <span className="b-line block font-display text-[clamp(3.2rem,8.5vw,8.5rem)] uppercase">Start your</span>
          </span>
          <span className="-ml-3 block overflow-hidden pl-3">
            <span className="b-line block pb-[0.18em] font-serif text-[clamp(3rem,8vw,8rem)] italic">
              <span className="text-gradient -ml-[0.1em] pl-[0.1em] pr-[0.08em]">project.</span>
            </span>
          </span>
        </h2>
        <p className="readable max-w-sm text-bone/90">
          Share a few details and you&apos;ll get a reply within a day with honest thoughts on scope, timeline and a fixed price. No commitment.
        </p>
      </div>

      {status === "sent" ? (
        <div className="b-form glass mt-16 rounded-3xl p-8 text-center sm:p-14" role="status" aria-live="polite">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-blood text-3xl text-ink">✓</div>
          <h3 className="mt-6 font-display text-4xl uppercase sm:text-5xl">Inquiry sent</h3>
          <p className="mx-auto mt-4 max-w-md text-bone/90">
            Thanks, {v.name.split(" ")[0]}. Your inquiry has been delivered. You&apos;ll hear back at {v.email} or on WhatsApp, usually within a day.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a
              href={inquiryWhatsAppLink(payload())}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-bone/40 px-6 py-3.5 font-mono text-[11px] uppercase tracking-[0.2em] text-bone hover:border-bone"
            >
              Also message on WhatsApp ↗
            </a>
            <button
              onClick={() => {
                setV(EMPTY);
                setFlexible(false);
                setStatus("idle");
              }}
              className="rounded-full px-6 py-3.5 font-mono text-[11px] uppercase tracking-[0.2em] text-bone/85 hover:text-bone"
            >
              Send another
            </button>
          </div>
        </div>
      ) : (
        <form ref={form} onSubmit={submit} noValidate className="b-form glass relative mt-16 grid gap-8 rounded-3xl p-6 sm:p-10 lg:grid-cols-2" aria-describedby={id("note")}>
          {/* Honeypot (hidden from people and screen readers) */}
          <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden>
            <label>
              Website
              <input tabIndex={-1} autoComplete="off" name="website" value={v.website} onChange={(e) => set("website", e.target.value)} />
            </label>
          </div>

          <div className="space-y-6">
            <div className="grid gap-6 sm:grid-cols-2">
              <Field id={id("name")} label="Your name" error={errors.name}>
                <input
                  id={id("name")}
                  name="name"
                  autoComplete="name"
                  className={`${field} border-bone/30`}
                  value={v.name}
                  maxLength={LIMITS.name}
                  onChange={(e) => set("name", e.target.value)}
                  aria-invalid={!!errors.name}
                  aria-describedby={describedBy("name")}
                  required
                />
              </Field>
              <Field id={id("email")} label="Email address" error={errors.email}>
                <input
                  id={id("email")}
                  name="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  className={`${field} border-bone/30`}
                  value={v.email}
                  maxLength={LIMITS.email}
                  onChange={(e) => set("email", e.target.value)}
                  aria-invalid={!!errors.email}
                  aria-describedby={describedBy("email")}
                  required
                />
              </Field>
            </div>

            <Field id={id("whatsapp")} label="WhatsApp number" error={errors.whatsapp} hint="With country code, e.g. +91 98765 43210">
              <input
                id={id("whatsapp")}
                name="whatsapp"
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                className={`${field} border-bone/30`}
                value={v.whatsapp}
                placeholder="+91"
                onChange={(e) => set("whatsapp", e.target.value)}
                aria-invalid={!!errors.whatsapp}
                aria-describedby={describedBy("whatsapp", true)}
                required
              />
            </Field>

            <div className="grid gap-6 sm:grid-cols-2">
              <Field id={id("service")} label="Service" error={errors.service}>
                <select
                  id={id("service")}
                  name="service"
                  className={`${field} border-bone/30 appearance-none`}
                  value={v.service}
                  onChange={(e) => set("service", e.target.value)}
                  aria-invalid={!!errors.service}
                  aria-describedby={describedBy("service")}
                  required
                >
                  <option value="" disabled>
                    Choose a service
                  </option>
                  {inquiryServices.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id={id("budget")} label="Project budget" error={errors.budget}>
                <select
                  id={id("budget")}
                  name="budget"
                  className={`${field} border-bone/30 appearance-none`}
                  value={v.budget}
                  onChange={(e) => set("budget", e.target.value)}
                  aria-invalid={!!errors.budget}
                  aria-describedby={describedBy("budget")}
                  required
                >
                  <option value="" disabled>
                    Choose a range
                  </option>
                  {inquiryBudgets.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <fieldset>
              <legend className="mb-2 font-mono text-[11px] uppercase tracking-[0.2em] text-ash">Package (optional)</legend>
              <div className="flex flex-wrap gap-2">
                {[{ id: "", name: "Not sure" }, ...packages].map((p) => (
                  <button
                    type="button"
                    key={p.id || "none"}
                    onClick={() => set("pkg", p.id)}
                    aria-pressed={(v.pkg || "") === p.id}
                    className={`rounded-full border px-4 py-2 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors ${
                      (v.pkg || "") === p.id ? "border-blood bg-blood text-ink" : "border-bone/30 text-bone/90 hover:border-bone/40"
                    }`}
                  >
                    {p.name}
                    {"from" in p ? ` · ${money(p.from)}` : ""}
                  </button>
                ))}
              </div>
            </fieldset>

            <Field id={id("deadline")} label="Expected deadline" error={errors.deadline}>
              <div className="flex flex-wrap items-center gap-4">
                <input
                  id={id("deadline")}
                  name="deadline"
                  type="date"
                  min={minDate || undefined}
                  disabled={flexible}
                  className={`${field} border-bone/30 max-w-[14rem] [color-scheme:dark] disabled:opacity-40`}
                  value={v.deadline}
                  onChange={(e) => set("deadline", e.target.value)}
                  aria-invalid={!!errors.deadline}
                  aria-describedby={describedBy("deadline")}
                />
                <label className="flex cursor-pointer items-center gap-2 text-sm text-bone/90">
                  <input
                    type="checkbox"
                    checked={flexible}
                    onChange={(e) => {
                      setFlexible(e.target.checked);
                      if (errors.deadline) setErrors((x) => ({ ...x, deadline: undefined }));
                    }}
                    className="h-4 w-4 accent-[#ff4a5a]"
                  />
                  No fixed deadline
                </label>
              </div>
            </Field>
          </div>

          <div className="flex flex-col gap-5">
            <Field
              id={id("description")}
              label="Project description"
              error={errors.description}
              hint={`What you need, who it's for, links you like. ${v.description.length}/${LIMITS.description}`}
            >
              <textarea
                id={id("description")}
                name="description"
                className={`${field} border-bone/30 min-h-56 resize-y`}
                value={v.description}
                maxLength={LIMITS.description}
                onChange={(e) => set("description", e.target.value)}
                aria-invalid={!!errors.description}
                aria-describedby={describedBy("description", true)}
                data-lenis-prevent
                required
              />
            </Field>

            {!online && (
              <div className="rounded-2xl border border-bone/30 bg-bone/[0.03] p-4 text-sm text-bone/90" role="note">
                {mode === "saved"
                  ? "This opens WhatsApp with every detail already written, and saves a copy of your inquiry with us so it doesn't get lost."
                  : "This form sends your inquiry through WhatsApp with every detail already written."}
              </div>
            )}

            {status === "error" && (
              <div className="rounded-2xl border border-blood/50 bg-blood/10 p-4 text-sm text-bone" role="alert">
                {message}{" "}
                <a href={inquiryWhatsAppLink(payload())} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-blood">
                  Send it on WhatsApp instead ↗
                </a>
              </div>
            )}

            <button
              type="submit"
              disabled={status === "sending"}
              data-cursor="SEND"
              className="btn-glow mt-auto flex items-center justify-center gap-3 rounded-full bg-blood py-4 font-mono text-xs font-medium uppercase tracking-[0.2em] text-ink transition-transform hover:scale-[1.01] disabled:cursor-wait disabled:opacity-60"
            >
              {status === "sending" && <span className="h-4 w-4 animate-spin rounded-full border-2 border-ink/30 border-t-ink" aria-hidden />}
              {status === "sending"
                ? "Sending…"
                : online
                  ? `Send inquiry${chosenPkg ? ` · ${chosenPkg.name}` : ""} →`
                  : "Send via WhatsApp ↗"}
            </button>
            {online && (
              <a
                href={inquiryWhatsAppLink(payload())}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-bone/35 py-3.5 text-center font-mono text-[11px] uppercase tracking-[0.2em] text-bone/95 transition-colors hover:border-blood hover:text-bone"
              >
                Prefer WhatsApp? Chat now ↗
              </a>
            )}
            <p id={id("note")} className="text-center text-xs text-bone/80">
              Your details are used only to reply to this inquiry. See the{" "}
              <a href="/privacy" className="underline underline-offset-2 hover:text-bone">
                Privacy Policy
              </a>
              .
            </p>
          </div>
        </form>
      )}
    </section>
  );
}
