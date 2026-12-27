import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy",
  description: "How to cancel a KNC404 project or store order, when you get your money back, what can be returned, and how fast refunds are paid.",
  alternates: { canonical: "/refunds" },
};

export default function Refunds() {
  return (
    <LegalPage
      kicker="Legal"
      title="Refunds & Cancellation"
      intro="Clear rules, so nobody is surprised. This policy covers design and development projects and orders from the KNC store."
      sections={[
        {
          h: "Projects: cancelling before work starts",
          p: ["If you cancel before design work has started, your advance is refunded in full."],
        },
        {
          h: "Projects: cancelling during the project",
          list: [
            "If you cancel after work has started, you pay for the work completed up to that point, based on the stages in your quote.",
            "Any part of the advance beyond the value of the completed work is refunded.",
            "You receive everything completed and paid for up to the cancellation.",
          ],
        },
        {
          h: "Projects: after delivery",
          p: [
            "Once the project has been delivered and approved, payments are not refundable. Bugs in the delivered work are fixed free of charge during the included support period.",
          ],
        },
        {
          h: "If KNC cancels",
          p: ["If KNC cannot complete a project, you get a full refund for any work not yet delivered."],
        },
        {
          h: "Store orders",
          list: [
            "You can cancel an order for a full refund any time before it is dispatched.",
            "If an item arrives damaged, defective or wrong, report it within 48 hours of delivery with an unboxing video, and you'll get a replacement or a full refund.",
            "Opened electronics and security tools can't be returned for a change of mind.",
          ],
        },
        {
          h: "How refunds are paid",
          p: ["Approved refunds are paid back to the original payment method (for example UPI or bank transfer) within 7 working days."],
        },
        {
          h: "Questions",
          p: ["Reach out on WhatsApp, Instagram or email (links are in the footer) and mention your project or order."],
        },
      ]}
    />
  );
}
