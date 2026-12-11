import type { Metadata } from "next";
import Link from "next/link";
import { Clock, Globe, Mail, MapPin, ShieldCheck } from "lucide-react";
import { LegalPageShell } from "@/components/legal/LegalPageShell";

export const metadata: Metadata = {
  title: "Contact Us — THI Skills",
  description:
    "Official support email, billing assistance, grievance redressal, and operational contact details for THI Skills.",
};

export default function ContactPage() {
  return (
    <LegalPageShell
      activePath="/contact"
      eyebrow="SUPPORT · GRIEVANCE & BILLING DESK"
      title="Contact Us"
      subtitle="Have a question about THI Skills roadmaps, UPI/Razorpay payments, refunds, or account support? Reach our team directly below."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-[14px] border border-[#e4e4e7] bg-[#fafbfc] p-5">
          <div className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#104bff]/10 text-[#104bff]">
            <Mail className="h-4.5 w-4.5" strokeWidth={1.8} />
          </div>
          <h2 className="mt-3 text-[15px] font-semibold text-[#09090b]">
            Customer &amp; Billing Support
          </h2>
          <p className="mt-1 text-[13px] text-[#52525b]">
            For account help, Razorpay payment queries, refund requests, or
            technical issues:
          </p>
          <a
            href="mailto:support@thi-skills.com"
            className="mt-2.5 inline-block font-mono text-[13px] font-semibold text-[#104bff] hover:underline"
          >
            support@thi-skills.com
          </a>
          <div className="mt-1 text-[12px] text-[#71717a]">
            Alternate / Founder Desk:{" "}
            <a
              href="mailto:ayush.kumar.sahoo10@gmail.com"
              className="text-[#3f3f46] underline"
            >
              ayush.kumar.sahoo10@gmail.com
            </a>
          </div>
        </div>

        <div className="rounded-[14px] border border-[#e4e4e7] bg-[#fafbfc] p-5">
          <div className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#1f9e68]/10 text-[#1f9e68]">
            <Clock className="h-4.5 w-4.5" strokeWidth={1.8} />
          </div>
          <h2 className="mt-3 text-[15px] font-semibold text-[#09090b]">
            Support Hours &amp; Response SLA
          </h2>
          <p className="mt-1 text-[13px] text-[#52525b]">
            Monday to Saturday, 10:00 AM – 7:00 PM IST (excluding Indian public
            holidays).
          </p>
          <div className="mt-2.5 font-mono text-[12px] font-medium text-[#18181b]">
            Typical reply time: Within 24 business hours
          </div>
        </div>

        <div className="rounded-[14px] border border-[#e4e4e7] bg-[#fafbfc] p-5">
          <div className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#6a4cf5]/10 text-[#6a4cf5]">
            <MapPin className="h-4.5 w-4.5" strokeWidth={1.8} />
          </div>
          <h2 className="mt-3 text-[15px] font-semibold text-[#09090b]">
            Operating Entity &amp; Location
          </h2>
          <p className="mt-1 text-[13px] text-[#52525b]">
            <strong>THI Skills</strong> (Part of the THI Ecosystem)
            <br />
            Operated by Ayush Kumar Sahoo
            <br />
            Odisha, India
          </p>
        </div>

        <div className="rounded-[14px] border border-[#e4e4e7] bg-[#fafbfc] p-5">
          <div className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#d97706]/10 text-[#d97706]">
            <Globe className="h-4.5 w-4.5" strokeWidth={1.8} />
          </div>
          <h2 className="mt-3 text-[15px] font-semibold text-[#09090b]">
            Official Platform Links
          </h2>
          <ul className="mt-2 space-y-1.5 text-[13px] text-[#3f3f46]">
            <li>
              Website:{" "}
              <Link href="/" className="text-[#104bff] underline">
                https://thi-skills.com
              </Link>
            </li>
            <li>
              Interactive Studio:{" "}
              <Link href="/studio" className="text-[#104bff] underline">
                https://thi-skills.com/studio
              </Link>
            </li>
            <li>
              Refund Policy:{" "}
              <Link href="/refund" className="text-[#104bff] underline">
                https://thi-skills.com/refund
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <section className="rounded-[14px] border border-[#e4e4e7] bg-white p-5">
        <div className="flex items-start gap-2.5">
          <ShieldCheck
            className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#104bff]"
            strokeWidth={1.8}
          />
          <div className="space-y-1.5 text-[13px] text-[#52525b]">
            <div className="font-semibold text-[#09090b]">
              For Faster Payment &amp; Refund Resolution
            </div>
            <p>
              When writing about a transaction, please include your{" "}
              <strong>registered account email</strong>, the{" "}
              <strong>plan selected</strong> (Pro Monthly ₹299 or Yearly Career
              Pass ₹2,499), and your <strong>Razorpay Order / Payment ID</strong>{" "}
              (visible inside your Studio Billing modal and Razorpay receipt
              email).
            </p>
          </div>
        </div>
      </section>
    </LegalPageShell>
  );
}
