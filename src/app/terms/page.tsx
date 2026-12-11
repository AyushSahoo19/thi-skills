import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/legal/LegalPageShell";

export const metadata: Metadata = {
  title: "Terms & Conditions — THI Skills",
  description:
    "Terms of Service governing access, digital plans, AI skill roadmaps, and acceptable use on THI Skills (thi-skills.com).",
};

export default function TermsPage() {
  return (
    <LegalPageShell
      activePath="/terms"
      eyebrow="LEGAL · TERMS OF SERVICE"
      title="Terms & Conditions"
      subtitle="Please read these Terms & Conditions carefully before creating an account or purchasing a paid plan on THI Skills (https://thi-skills.com)."
    >
      <section className="space-y-2.5">
        <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[#09090b]">
          1. About THI Skills &amp; Acceptance of Terms
        </h2>
        <p>
          THI Skills (&ldquo;we&rdquo;, &ldquo;our&rdquo;, &ldquo;us&rdquo;) is a
          digital learning intelligence and skill-roadmap software platform
          accessible at <strong>https://thi-skills.com</strong>. By accessing,
          registering for, or purchasing any plan on THI Skills, you agree to be
          bound by these Terms &amp; Conditions, our{" "}
          <Link href="/privacy" className="text-[#104bff] underline">
            Privacy Policy
          </Link>
          , and our{" "}
          <Link href="/refund" className="text-[#104bff] underline">
            Refund &amp; Cancellation Policy
          </Link>
          .
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[#09090b]">
          2. Nature of Digital Services &amp; Delivery
        </h2>
        <p>
          THI Skills provides exclusively <strong>digital software services</strong>{" "}
          delivered instantaneously online upon account creation or payment
          confirmation — including interactive phased skill blueprints,
          cross-platform course comparison matrices, segregated learning
          resources, cloud mastery tracking, and AI-assisted study planning. No
          physical goods are shipped.
        </p>
        <p>
          Third-party courses, books, and articles referenced inside THI Skills
          (such as Coursera, Udemy, YouTube, MIT OCW, or publisher websites) are
          owned and operated by their respective creators and platforms. Paid
          plans on THI Skills cover access to THI Skills&apos; software features
          and AI generation quotas, not tuition for third-party courses.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[#09090b]">
          3. Plans, Pricing (INR) &amp; Usage Quotas
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Free Starter (₹0 / forever):</strong> Includes flagship
            roadmaps, visual blueprint explorer, course comparison engine, and up
            to <strong>10 custom AI skill map generations</strong>.
          </li>
          <li>
            <strong>Pro Monthly (₹299 / 30 days):</strong> Includes up to{" "}
            <strong>100 custom AI skill map generations per month</strong>,
            extended AI Copilot conversations, and priority access to upcoming
            career tools.
          </li>
          <li>
            <strong>Yearly Career Pass (₹2,499 / 365 days):</strong> Includes{" "}
            <strong>unlimited custom AI skill map generations</strong>,
            unlimited AI Copilot conversations, and early access to portfolio,
            resume, and direct hiring channels as they launch.
          </li>
        </ul>
        <p>
          All prices are listed in <strong>Indian Rupees (INR)</strong> inclusive
          of applicable platform taxes unless stated otherwise at checkout.
          Payments are processed securely via authorized payment gateways
          (Razorpay).
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[#09090b]">
          4. User Accounts &amp; Acceptable Use
        </h2>
        <p>
          You are responsible for maintaining the confidentiality of your account
          credentials. You agree not to automate bulk scraping, abuse rate
          limits, attempt to bypass Row-Level Security or quota limits, resell
          account access, or submit unlawful or harmful prompts to the AI
          Copilot. We reserve the right to suspend accounts that engage in
          automated abuse or fraudulent chargebacks.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[#09090b]">
          5. AI-Generated Content Disclaimer
        </h2>
        <p>
          Custom roadmaps, syllabus suggestions, and Copilot responses are
          generated using artificial intelligence models alongside curated
          reference data. While we strive for high pedagogical accuracy, course
          prices, external links, and hiring trends may change over time. You
          retain ownership of your personal study notes and workspace progress,
          while THI Skills retains intellectual property rights over its software
          interface, scoring engine, and platform branding.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[#09090b]">
          6. Limitation of Liability &amp; Governing Law
        </h2>
        <p>
          THI Skills is provided on an &ldquo;as-is&rdquo; and
          &ldquo;as-available&rdquo; basis. To the maximum extent permitted by
          law, our total liability for any claim relating to paid services shall
          not exceed the amount you paid to THI Skills during the preceding 12
          months. These Terms are governed by the laws of <strong>India</strong>,
          and any disputes shall be subject to the exclusive jurisdiction of
          competent courts in India.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[#09090b]">
          7. Contact for Legal &amp; Account Queries
        </h2>
        <p>
          For any questions regarding these Terms, reach out to{" "}
          <a
            href="mailto:support@thi-skills.com"
            className="font-medium text-[#104bff] underline"
          >
            support@thi-skills.com
          </a>{" "}
          or visit our{" "}
          <Link href="/contact" className="text-[#104bff] underline">
            Contact Us
          </Link>{" "}
          page.
        </p>
      </section>
    </LegalPageShell>
  );
}
