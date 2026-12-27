import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { dealText } from "@/content/deals";
import { terms } from "@/content/studio";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "The terms for KNC's website, design, ad and development services, and for orders from the KNC store.",
  alternates: { canonical: "/terms" },
};

export default function Terms() {
  return (
    <LegalPage
      kicker="Legal"
      title="Terms & Conditions"
      intro="These terms apply to projects commissioned from KNC and to orders placed through the KNC store. Each project also gets a written quote; if the quote and these terms differ, the quote wins for that project."
      sections={[
        {
          h: "Quotes and scope",
          list: [
            "Prices on this website are starting prices. Every project gets a written quote describing the scope, deliverables, timeline and price.",
            "Work starts once you accept the quote and the advance payment is received.",
            "Anything outside the agreed scope is quoted separately before it is done.",
          ],
        },
        { h: "Payment", list: terms.payment },
        {
          h: "Offers",
          list: [
            dealText.follow,
            dealText.first,
            `The free ads: ${dealText.ads}`,
            `${dealText.both} They can't be paid out in cash.`,
            "The first-order offer counts once per customer. Every offer is checked and confirmed in the chat before you pay, and the price in your written quote already includes it.",
          ],
        },
        { h: "Revisions", list: terms.revisions },
        { h: "Timelines", list: terms.timelines },
        {
          h: "Your responsibilities",
          list: [
            "Provide content (text, images, logos, product details) on time, and make sure you have the right to use it.",
            "Give consolidated, timely feedback at each review stage.",
            "Keep access details (domain, hosting, accounts) you share with us up to date.",
          ],
        },
        {
          h: "Ownership",
          list: [
            "Once the final payment is made, you own the final design and the code written specifically for your project.",
            "Open-source libraries keep their own licences. General-purpose tools and techniques KNC already had, or developed independently, remain KNC's and may be reused.",
            "KNC may show the finished work in its portfolio unless you ask in writing for it to stay private.",
          ],
        },
        {
          h: "Support and warranty",
          list: [
            "Each package includes a support period after launch (see the package comparison) for fixing bugs in the delivered work.",
            "New features, content changes and issues caused by third-party services or later changes by others are outside the included support and are quoted separately.",
          ],
        },
        {
          h: "Store orders",
          list: [
            "Orders are placed by sending a message from the cart and are confirmed only when KNC replies with availability, final price and delivery time.",
            "Prices are in Indian rupees. Items marked “Ask price” are quoted on confirmation.",
            "Some products are resold from other makers; their brand and product names belong to their owners.",
            "Some products are tools for wireless, RFID and USB security research. They are sold for learning and for authorized testing only. You are responsible for using them lawfully and only on networks, devices and systems you own or have written permission to test.",
          ],
        },
        {
          h: "Limitation of liability",
          p: [
            "KNC's total liability for any project or order is limited to the amount you paid for it. KNC is not liable for indirect losses such as lost profits or data, or for outages of third-party services.",
          ],
        },
        {
          h: "Cancellation",
          p: ["Either side may end a project in writing. Payments and refunds on cancellation follow the Refund & Cancellation Policy."],
        },
        {
          h: "Governing law",
          p: ["These terms are governed by the laws of India."],
        },
      ]}
    />
  );
}
