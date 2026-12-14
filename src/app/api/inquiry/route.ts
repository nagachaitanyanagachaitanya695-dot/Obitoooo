import { inquiryText, validateInquiry } from "@/lib/inquiry";
import { site } from "@/content/site";

/**
 * Project inquiries.
 *
 * Delivery is real or it fails loudly: there is no "pretend it worked" path.
 * Configure ONE of these in Vercel → Project → Settings → Environment Variables, then redeploy:
 *
 *   RESEND_API_KEY      API key from resend.com. Emails go to INQUIRY_TO_EMAIL (defaults to the
 *                       site's contact email). With Resend's test sender the recipient must be the
 *                       email of the Resend account; verify a domain and set RESEND_FROM to send elsewhere.
 *   FORMSPREE_FORM_ID   The id from a formspree.io form URL (https://formspree.io/f/<id>).
 */

const MAX_BODY = 20_000;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>(); // best-effort, per server instance

const provider = () => (process.env.RESEND_API_KEY ? "resend" : process.env.FORMSPREE_FORM_ID ? "formspree" : null);

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET() {
  return json({ configured: provider() !== null });
}

export async function POST(request: Request) {
  const len = Number(request.headers.get("content-length") || 0);
  if (len > MAX_BODY) return json({ ok: false, error: "That message is too long." }, 413);

  const ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) return json({ ok: false, error: "Too many requests. Please wait a few minutes, or message on WhatsApp." }, 429);

  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY) return json({ ok: false, error: "That message is too long." }, 413);
    body = JSON.parse(text);
  } catch {
    return json({ ok: false, error: "Invalid request." }, 400);
  }

  const { data, errors, ok } = validateInquiry(body, { serverTolerance: true });
  if (!ok) return json({ ok: false, error: "Please fix the highlighted fields.", fields: errors }, 422);

  // Bots fill the hidden field. Drop silently so they don't learn the trick.
  if (data.website) return json({ ok: true });

  const which = provider();
  if (!which) {
    return json(
      { ok: false, code: "not_configured", error: "Online sending isn't switched on yet. Your message was not sent. Please use WhatsApp instead." },
      503,
    );
  }

  recent.push(now);
  hits.set(ip, recent);

  const subject = `New project inquiry: ${data.service} (${data.name})`;
  const text = inquiryText(data);

  try {
    let res: Response;
    if (which === "resend") {
      res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: process.env.RESEND_FROM || `${site.name} Inquiries <onboarding@resend.dev>`,
          to: [process.env.INQUIRY_TO_EMAIL || site.email],
          reply_to: data.email,
          subject,
          text,
        }),
        signal: AbortSignal.timeout(10_000),
      });
    } else {
      res = await fetch(`https://formspree.io/f/${process.env.FORMSPREE_FORM_ID}`, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, _subject: subject, _replyto: data.email, message: text }),
        signal: AbortSignal.timeout(10_000),
      });
    }
    if (!res.ok) {
      console.error("inquiry delivery failed", which, res.status, await res.text().catch(() => ""));
      return json({ ok: false, error: "The message couldn't be delivered right now. Please try again, or use WhatsApp." }, 502);
    }
  } catch (err) {
    console.error("inquiry delivery error", which, err);
    return json({ ok: false, error: "The message couldn't be delivered right now. Please try again, or use WhatsApp." }, 502);
  }

  return json({ ok: true });
}
