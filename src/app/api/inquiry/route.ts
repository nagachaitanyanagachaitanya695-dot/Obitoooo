import { after } from "next/server";
import { inquiryText, validateInquiry, type Inquiry } from "@/lib/inquiry";
import { fetchWithRetry } from "@/lib/retry";
import { dbConfigured } from "@/lib/server/db";
import { countUp } from "@/lib/server/cache";
import { clientIp, fingerprint, json, limiter, readJson, sameOrigin } from "@/lib/server/guard";
import { emailProvider, inquiryMode, markEmailed, saveInquiry } from "@/lib/server/inbox";
import { site } from "@/content/site";

/**
 * Project inquiries.
 *
 * Delivery is real or it fails loudly: there is no "pretend it worked" path.
 * Configure in Vercel → Project → Settings → Environment Variables, then redeploy:
 *
 *   DATABASE_URL        Saves every inquiry (see src/lib/server/db.ts).
 *   RESEND_API_KEY      API key from resend.com. Emails go to INQUIRY_TO_EMAIL (defaults to the
 *                       site's contact email). With Resend's test sender the recipient must be the
 *                       email of the Resend account; verify a domain and set RESEND_FROM to send elsewhere.
 *   FORMSPREE_FORM_ID   The id from a formspree.io form URL (https://formspree.io/f/<id>).
 */
export const maxDuration = 30;

const MAX_BODY = 20_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const limit = limiter(8, 10 * 60 * 1000);

function email(which: "resend" | "formspree", key: string, data: Inquiry) {
  const subject = `New project inquiry: ${data.service} (${data.name})`;
  const text = inquiryText(data);
  const signal = () => AbortSignal.timeout(8_000);
  if (which === "resend")
    return fetchWithRetry("https://api.resend.com/emails", () => ({
      method: "POST",
      // Resend drops a repeat with the same key, so a retry can never send the email twice
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": key },
      body: JSON.stringify({
        from: process.env.RESEND_FROM || `${site.name} Inquiries <onboarding@resend.dev>`,
        to: [process.env.INQUIRY_TO_EMAIL || site.email],
        reply_to: data.email,
        subject,
        text,
      }),
      signal: signal(),
    }));
  // Formspree has no such key: one attempt, so nothing is ever sent twice
  return fetchWithRetry(
    `https://formspree.io/f/${process.env.FORMSPREE_FORM_ID}`,
    () => ({
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, _subject: subject, _replyto: data.email, message: text }),
      signal: signal(),
    }),
    { tries: 1 },
  );
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ ok: false, error: "Request blocked." }, 403);

  const ip = clientIp(request);
  const tooMany = () => json({ ok: false, error: "Too many requests. Please wait a few minutes, or message on WhatsApp." }, 429);
  if (limit.blocked(ip)) return tooMany();

  const body = await readJson(request, MAX_BODY);
  if (!body) return json({ ok: false, error: "Invalid request, or the message is too long." }, 400);

  const { data, errors, ok } = validateInquiry(body, { serverTolerance: true });
  if (!ok) return json({ ok: false, error: "Please fix the highlighted fields.", fields: errors }, 422);

  // Bots fill the hidden field. Drop silently so they don't learn the trick.
  if (data.website) return json({ ok: true });

  if (inquiryMode() === "whatsapp")
    return json({ ok: false, code: "not_configured", error: "Online sending isn't switched on yet. Your message was not sent. Please use WhatsApp instead." }, 501);

  limit.hit(ip);
  // with Redis the count holds for all servers together
  if (((await countUp(`inquiry:${fingerprint(ip)}`, 600)) ?? 0) > 8) return tooMany();
  const key = typeof body.key === "string" && UUID.test(body.key) ? body.key : crypto.randomUUID();

  let saved = false;
  if (dbConfigured()) {
    try {
      await saveInquiry(key, data);
      saved = true;
    } catch (err) {
      console.error("inquiry not saved:", (err as Error).message);
    }
  }

  const which = emailProvider();
  let emailed = false;
  if (which) {
    try {
      const res = await email(which, key, data);
      emailed = res.ok;
      if (!res.ok) console.error("inquiry email failed:", which, res.status, await res.text().catch(() => ""));
    } catch (err) {
      console.error("inquiry email error:", which, (err as Error).message);
    }
  }
  if (saved && emailed) after(() => markEmailed(key).catch(() => {}));

  if (saved || emailed) return json({ ok: true });
  if (!which) return json({ ok: false, error: "The server is busy. Please try again, or use WhatsApp." }, 503, { "Retry-After": "2" });
  return json({ ok: false, error: "The message couldn't be delivered right now. Please try again, or use WhatsApp." }, 502);
}
