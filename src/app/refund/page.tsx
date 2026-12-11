import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/legal/LegalPageShell";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy — THI Skills",
  description:
    "Clear cancellation terms, refund eligibility, and 5-7 working day processing timeline for THI Skills paid plans.",
};

export default function RefundPage() {
  return (
    <LegalPageShell
      activePath="/refund"
      eyebrow="BILLING · CANCELLATION & REFUNDS"
      title="Refund & Cancellation Policy"
      subtitle="Transparent, student-friendly billing terms for Pro Monthly (₹299) and Yearly Career Pass (₹2,499) digital plans on THI Skills."
    >
      <section className="space-y-2.5">
        <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[#09090b]">
          1. Instant Digital Access &amp; Free Trial First
        </h2>
        <p>
          Every user can explore THI Skills completely free on the{" "}
          <strong>Free Starter (₹0)</strong> plan — including all flagship
          roadmaps, visual blueprints, course comparisons, and up to{" "}
          <strong>10 free custom AI skill map generations</strong> — before
          choosing to upgrade to a paid plan. Paid access is activated
          immediately online upon payment verification (no physical shipping is
          involved).
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[#09090b]">
          2. Cancellation Policy
        </h2>
        <p>
          Our <strong>Pro Monthly (30-Day Pass)</strong> and{" "}
          <strong>Yearly Career Pass (365-Day Pass)</strong> do not trap you in
          unexpected renewals. If you choose not to renew after your pass expires
          (or cancel any future recurring renewal prior to the next billing
          cycle), your paid features remain active until the end of the already
          paid period, after which your account smoothly reverts to the Free
          Starter tier while keeping all your saved roadmaps intact.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[#09090b]">
          3. Refund Eligibility (7-Day Fair-Use Window)
        </h2>
        <p>You are eligible for a full refund in the following cases:</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Duplicate / Failed-Activation Charge:</strong> If your
            bank/UPI account was debited twice or your paid tier was not
            activated due to a technical issue.
          </li>
          <li>
            <strong>7-Day First-Time Purchase Guarantee:</strong> If you are not
            satisfied with Pro Monthly or Yearly Career Pass within{" "}
            <strong>7 calendar days</strong> of your initial purchase AND have
            consumed fewer than <strong>5 paid AI skill map generations</strong>{" "}
            since upgrading.
          </li>
        </ul>
        <p>
          Refund requests made after 7 calendar days of purchase, or after
          substantial consumption of AI generation quotas, are generally not
          eligible for partial or prorated refunds except where required by
          applicable Indian consumer protection law.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[#09090b]">
          4. How to Request a Refund &amp; Processing Timeline
        </h2>
        <ol className="list-decimal space-y-1.5 pl-5">
          <li>
            Email{" "}
            <a
              href="mailto:support@thi-skills.com"
              className="font-medium text-[#104bff] underline"
            >
              support@thi-skills.com
            </a>{" "}
            from your registered account email with the subject line{" "}
            <code>Refund Request — [Razorpay Payment ID]</code>.
          </li>
          <li>
            Our support team reviews and responds to all billing requests within{" "}
            <strong>24–48 business hours</strong>.
          </li>
          <li>
            Once approved, refunds are initiated immediately via Razorpay back to
            your <strong>original payment method</strong> (UPI, Credit/Debit
            Card, or Netbanking) and typically reflect within{" "}
            <strong>5–7 working days</strong> depending on your bank.
          </li>
        </ol>
      </section>

      <section className="rounded-[12px] border border-[#104bff]/20 bg-[#f5f8ff] p-4 text-[13px] text-[#1e3a8a]">
        Need urgent help with a UPI or card payment? Contact us directly via our{" "}
        <Link href="/contact" className="font-semibold underline">
          Contact Us
        </Link>{" "}
        page and include your Razorpay Order ID or Payment ID.
      </section>
    </LegalPageShell>
  );
}
