import "server-only";
import type { Inquiry } from "@/lib/inquiry";
import { dbConfigured, read, write } from "./db";

export const STATUSES = ["new", "replied", "won", "closed"] as const;
export type InquiryRow = {
  id: string;
  name: string;
  email: string;
  whatsapp: string;
  service: string;
  budget: string;
  deadline: string;
  package: string | null;
  description: string;
  status: (typeof STATUSES)[number];
  emailed: boolean;
  created_at: string;
};

export const emailProvider = () => (process.env.RESEND_API_KEY ? "resend" : process.env.FORMSPREE_FORM_ID ? "formspree" : null);

/**
 * How the inquiry form delivers, decided once at build time so visitors never have to ask the server.
 *  online:   emailed (and saved, if there is a database)
 *  saved:    opens WhatsApp, and a copy is saved in the database
 *  whatsapp: opens WhatsApp only
 */
export type InquiryMode = "online" | "saved" | "whatsapp";
export const inquiryMode = (): InquiryMode => (emailProvider() ? "online" : dbConfigured() ? "saved" : "whatsapp");

/** Saves an inquiry once per key, however many times the request is repeated. */
export async function saveInquiry(key: string, d: Inquiry) {
  await write(
    `INSERT INTO inquiries (request_key, name, email, whatsapp, service, budget, deadline, package, description)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (request_key) DO NOTHING`,
    [key, d.name, d.email, d.whatsapp, d.service, d.budget, d.deadline, d.pkg ?? null, d.description],
  );
}

export const markEmailed = (key: string) => write("UPDATE inquiries SET emailed = true WHERE request_key = $1", [key]);

/** One page, newest first. Pages by id (not OFFSET), so page 1,000 is as fast as page 1. */
export function listInquiries({ before, status, search, limit }: { before?: string; status?: string; search?: string; limit: number }) {
  return read<InquiryRow>(
    `SELECT id, name, email, whatsapp, service, budget, deadline, package, description, status, emailed, created_at
       FROM inquiries
      WHERE ($1::bigint IS NULL OR id < $1)
        AND ($2::text IS NULL OR status = $2)
        AND ($3::text IS NULL OR name ILIKE $3 OR email ILIKE $3 OR whatsapp ILIKE $3 OR description ILIKE $3)
      ORDER BY id DESC LIMIT $4`,
    [before ?? null, status ?? null, search ? `%${search.replace(/[\\%_]/g, "\\$&")}%` : null, limit],
  );
}
