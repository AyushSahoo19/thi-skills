import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/legal/LegalPageShell";

export const metadata: Metadata = {
  title: "Privacy Policy — THI Skills",
  description:
    "How THI Skills collects, stores, secures, and uses your account, study progress, and payment metadata.",
};

export default function PrivacyPage() {
  return (
    <LegalPageShell
      activePath="/privacy"
      eyebrow="LEGAL · DATA PROTECTION"
      title="Privacy Policy"
      subtitle="We are committed to protecting your personal data and keeping your learning workspace private, transparent, and secure."
    >
      <section className="space-y-2.5">
        <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[#09090b]">
          1. Information We Collect
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Account Information:</strong> Your display name, email
            address, and authentication provider metadata when you sign up via
            Email/Password or Google OAuth.
          </li>
          <li>
            <strong>Learning Workspace Data:</strong> Custom AI skill blueprints
            you generate, completed syllabus topics, daily study hour settings,
            purpose selections, and AI Copilot chat history stored privately in
            your workspace.
          </li>
          <li>
            <strong>Payment Metadata:</strong> Plan tier, INR order amount,
            Razorpay Order ID, and Razorpay Payment ID for invoicing and access
            activation.{" "}
            <strong>
              We never collect, see, or store your UPI PIN, credit/debit card
              numbers, CVV, or netbanking passwords
            </strong>{" "}
            — all payment instruments are processed directly by PCI-DSS
            compliant payment gateway infrastructure (Razorpay).
          </li>
          <li>
            <strong>Aggregated Analytics:</strong> Privacy-friendly pageview and
            performance metrics via Vercel Web Analytics and Vercel Speed
            Insights to improve load speed and usability.
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[#09090b]">
          2. How We Use Your Data
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            Authenticate your account and isolate your private workspace using
            PostgreSQL Row-Level Security (RLS).
          </li>
          <li>
            Generate personalized skill blueprints, course recommendations, and
            contextual AI Copilot study guidance.
          </li>
          <li>
            Verify Razorpay transactions, activate Pro/Yearly plans, enforce
            fair-use generation quotas, and prevent automated abuse.
          </li>
          <li>
            Send transactional emails (account verification, password resets,
            billing receipts, and support replies). We do not sell your personal
            data to third-party advertisers.
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[#09090b]">
          3. Trusted Infrastructure Sub-Processors
        </h2>
        <p>
          To deliver THI Skills reliably, limited data is processed by trusted
          cloud infrastructure providers under strict security controls:
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Supabase:</strong> Managed PostgreSQL cloud database &amp;
            user authentication with Row-Level Security.
          </li>
          <li>
            <strong>Vercel:</strong> Application hosting, TLS encryption, and
            aggregated performance analytics.
          </li>
          <li>
            <strong>Google Gemini API:</strong> Processing your explicit skill
            roadmap generation and AI Copilot prompts.
          </li>
          <li>
            <strong>Razorpay:</strong> Secure INR payment processing (UPI,
            Cards, Netbanking).
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[#09090b]">
          4. Data Security &amp; Retention
        </h2>
        <p>
          All traffic between your browser and THI Skills is encrypted over
          HTTPS/TLS. User tables are protected by strict database Row-Level
          Security so only your authenticated account can view your personal
          progress, custom blueprints, and billing history. We retain your
          account data for as long as your account remains active, or as
          required for financial accounting and legal compliance.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[#09090b]">
          5. Your Rights &amp; Data Deletion
        </h2>
        <p>
          You may request access to, correction of, or permanent deletion of your
          THI Skills account and stored workspace data at any time by emailing{" "}
          <a
            href="mailto:support@thi-skills.com"
            className="font-medium text-[#104bff] underline"
          >
            support@thi-skills.com
          </a>{" "}
          from your registered email address. Deletion requests are processed
          within 7 working days. See our{" "}
          <Link href="/contact" className="text-[#104bff] underline">
            Contact Us
          </Link>{" "}
          page for additional support details.
        </p>
      </section>
    </LegalPageShell>
  );
}
