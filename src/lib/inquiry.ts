/**
 * Project inquiry: shared by the form (browser) and /api/inquiry (server),
 * so both sides validate exactly the same way.
 */
import { inquiryBudgets, inquiryServices } from "@/content/studio";
import { packages, site } from "@/content/site";

export type Inquiry = {
  name: string;
  email: string;
  whatsapp: string;
  service: string;
  budget: string;
  description: string;
  /** YYYY-MM-DD, or "flexible" */
  deadline: string;
  pkg?: string;
  /** Honeypot: humans never see or fill this. */
  website?: string;
};

export type InquiryErrors = Partial<Record<keyof Inquiry, string>>;

export const LIMITS = { name: 80, email: 120, description: 3000, minDescription: 20 };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const cleanPhone = (v: string) => v.replace(/[\s\-().]/g, "");

/** Today's date as YYYY-MM-DD in the visitor's (or server's) local time. */
export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function validateInquiry(raw: Partial<Record<keyof Inquiry, unknown>>, opts: { serverTolerance?: boolean } = {}) {
  const str = (k: keyof Inquiry) => (typeof raw[k] === "string" ? (raw[k] as string).trim() : "");
  const data: Inquiry = {
    name: str("name"),
    email: str("email"),
    whatsapp: cleanPhone(str("whatsapp")),
    service: str("service"),
    budget: str("budget"),
    description: str("description"),
    deadline: str("deadline"),
    pkg: str("pkg") || undefined,
    website: str("website"),
  };
  const errors: InquiryErrors = {};

  if (data.name.length < 2) errors.name = "Please enter your name.";
  else if (data.name.length > LIMITS.name) errors.name = `Please keep your name under ${LIMITS.name} characters.`;

  if (!EMAIL.test(data.email) || data.email.length > LIMITS.email) errors.email = "Please enter a valid email address.";

  if (!/^\+?\d{10,15}$/.test(data.whatsapp)) errors.whatsapp = "Enter your WhatsApp number with country code, e.g. +91 98765 43210.";

  if (!(inquiryServices as readonly string[]).includes(data.service)) errors.service = "Please choose a service.";
  if (!(inquiryBudgets as readonly string[]).includes(data.budget)) errors.budget = "Please choose a budget range.";

  if (data.description.length < LIMITS.minDescription)
    errors.description = `Tell me a little more (at least ${LIMITS.minDescription} characters): what you need, who it's for, any links you like.`;
  else if (data.description.length > LIMITS.description) errors.description = `Please keep this under ${LIMITS.description} characters.`;

  if (data.deadline !== "flexible") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.deadline) || Number.isNaN(Date.parse(data.deadline))) errors.deadline = "Pick a date, or tick “No fixed deadline”.";
    else {
      // The server allows one day of slack for visitors in time zones ahead of it.
      const min = opts.serverTolerance ? new Date(Date.now() - 36 * 3600 * 1000).toISOString().slice(0, 10) : todayISO();
      if (data.deadline < min) errors.deadline = "The deadline can't be in the past.";
    }
  }

  if (data.pkg && !packages.some((p) => p.id === data.pkg)) data.pkg = undefined;

  return { data, errors, ok: Object.keys(errors).length === 0 };
}

const fmtDate = (iso: string) =>
  iso === "flexible" ? "Flexible / no fixed date" : new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

/** Plain-text summary used for the email body and the WhatsApp message. */
export function inquiryText(d: Inquiry) {
  const pkg = d.pkg ? packages.find((p) => p.id === d.pkg) : undefined;
  return [
    `Name: ${d.name}`,
    `Email: ${d.email}`,
    `WhatsApp: ${d.whatsapp}`,
    `Service: ${d.service}`,
    pkg ? `Package: ${pkg.name} (from ₹${pkg.from.toLocaleString("en-IN")})` : null,
    `Budget: ${d.budget}`,
    `Deadline: ${fmtDate(d.deadline)}`,
    "",
    "Project details:",
    d.description,
  ]
    .filter((l) => l !== null)
    .join("\n");
}

/** wa.me link with the full inquiry prefilled. Works with whatever has been filled in so far. */
export function inquiryWhatsAppLink(d: Partial<Inquiry>) {
  const lines = [`Hi ${site.name}! I'd like to start a project (via ${site.domain}).`, ""];
  if (d.name) lines.push(`Name: ${d.name}`);
  if (d.email) lines.push(`Email: ${d.email}`);
  if (d.service) lines.push(`Service: ${d.service}`);
  if (d.pkg) {
    const pkg = packages.find((p) => p.id === d.pkg);
    if (pkg) lines.push(`Package: ${pkg.name} (from ₹${pkg.from.toLocaleString("en-IN")})`);
  }
  if (d.budget) lines.push(`Budget: ${d.budget}`);
  if (d.deadline) lines.push(`Deadline: ${fmtDate(d.deadline)}`);
  if (d.description) lines.push("", "Project details:", d.description);
  return `${site.whatsapp}?text=${encodeURIComponent(lines.join("\n"))}`;
}
