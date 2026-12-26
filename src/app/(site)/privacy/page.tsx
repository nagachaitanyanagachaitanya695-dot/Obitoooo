import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What KNC collects through this website, why, who it is shared with, and how to have it deleted.",
  alternates: { canonical: "/privacy" },
};

export default function Privacy() {
  return (
    <LegalPage
      kicker="Legal"
      title="Privacy Policy"
      intro="This page explains what information KNC (“we”, “I”) collects when you use obito-dev.vercel.app, why, and what control you have over it. The short version: only what you choose to send, used only to reply to you."
      sections={[
        {
          h: "What we collect",
          list: [
            "Project inquiries: the name, email address, WhatsApp number, service, budget, deadline and project description you enter in the inquiry form.",
            "Messages you send on WhatsApp, Instagram or by email after tapping a contact or checkout button.",
            "Your shopping cart, which is stored only in your own browser (local storage), like the scroll position kept for the current tab, and is never sent to us unless you send an order message.",
            "Standard technical logs kept by our hosting provider (for example IP address, browser type and the page requested), used for security and reliability.",
          ],
        },
        {
          h: "What we don't collect",
          p: [
            "This website does not use analytics, advertising trackers or tracking cookies, and does not sell or rent personal information to anyone.",
          ],
        },
        {
          h: "How we use it",
          list: [
            "To reply to your inquiry and prepare a quote.",
            "To deliver a project or an order you agreed to, including invoices and payment records.",
            "To keep the website secure and working.",
          ],
        },
        {
          h: "Who it is shared with",
          p: ["Only with the services needed to run the website and reply to you:"],
          list: [
            "Vercel, which hosts this website.",
            "A database provider that stores inquiry-form messages for KNC, when saving is switched on.",
            "An email delivery service (Resend or Formspree) that forwards inquiry-form messages to KNC, when online sending is switched on.",
            "Meta (WhatsApp, Instagram) or your email provider, when you choose to contact us that way. Their own privacy policies apply.",
          ],
        },
        {
          h: "How long we keep it",
          p: [
            "Inquiries that don't become projects are deleted within 12 months. Project and payment records are kept for as long as needed for the project and for tax and legal requirements.",
          ],
        },
        {
          h: "Your choices and rights",
          p: [
            "You can ask to see, correct or delete the personal information we hold about you at any time by contacting us through WhatsApp, Instagram or email (links are in the footer). We aim to follow applicable Indian data-protection law, including the Digital Personal Data Protection Act, 2023.",
          ],
        },
        {
          h: "Children",
          p: ["This website and our services are not directed at children under 18, and we don't knowingly collect their information."],
        },
        {
          h: "Changes",
          p: ["If this policy changes, the new version will be posted on this page with a new “last updated” date."],
        },
      ]}
    />
  );
}
