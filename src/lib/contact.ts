"use client";

import { site } from "@/content/site";

export const CONTACT_EVENT = "obito:contact";
/** Open the "how do you want to reach me?" picker. */
export const openContact = () => window.dispatchEvent(new Event(CONTACT_EVENT));

const hello = `Hi ${site.name}! I found you on ${site.domain}.`;

/**
 * Contact channels. Links open the app directly on phones (wa.me / ig.me are app links,
 * mailto opens the mail app). The number and address are never shown on the page.
 */
export const channels = [
  { id: "whatsapp", label: "WhatsApp", line: "Chat with me instantly", href: `${site.whatsapp}?text=${encodeURIComponent(hello)}`, external: true },
  { id: "instagram", label: "Instagram", line: "Slide into my DMs", href: site.instagramDM, external: true },
  { id: "email", label: "Email", line: "Write to me properly", href: `mailto:${site.email}?subject=${encodeURIComponent("Project enquiry")}`, external: false },
] as const;

export type ChannelId = (typeof channels)[number]["id"];
