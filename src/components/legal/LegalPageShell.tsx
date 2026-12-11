import Link from "next/link";
import { ArrowLeft, ArrowUpRight, ShieldCheck } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";

const LEGAL_NAV = [
  { href: "/terms", label: "Terms & Conditions" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/refund", label: "Refund & Cancellation" },
  { href: "/contact", label: "Contact Us" },
] as const;

export function LegalPageShell({
  activePath,
  eyebrow,
  title,
  subtitle,
  lastUpdated = "December 11, 2026",
  children,
}: {
  activePath: "/terms" | "/privacy" | "/refund" | "/contact";
  eyebrow: string;
  title: string;
  subtitle: string;
  lastUpdated?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#f5f6f8] text-[#18181b]">
      {/* Sticky Minimal Header */}
      <header className="sticky top-0 z-30 border-b border-[#e4e4e7] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[980px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 transition hover:opacity-85"
          >
            <BrandMark className="h-7 w-7" />
            <span className="text-[14.5px] font-semibold tracking-[-0.02em] text-[#09090b]">
              THI Skills
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[#e4e4e7] bg-white px-3 text-[12px] font-medium text-[#3f3f46] transition hover:bg-[#f4f4f6] hover:text-[#09090b]"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
              Home
            </Link>
            <Link
              href="/studio"
              className="inline-flex h-8 items-center gap-1 rounded-[8px] bg-[#104bff] px-3 text-[12px] font-medium text-white shadow-[0_1px_3px_rgba(16,75,255,0.28)] transition hover:bg-[#0a3ee0]"
            >
              Open Studio
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.8} />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Legal Content */}
      <main className="mx-auto max-w-[980px] px-4 py-10 sm:px-6 sm:py-14">
        {/* Quick Policy Switcher */}
        <nav
          aria-label="Legal and support pages"
          className="mb-6 flex flex-wrap items-center gap-1.5"
        >
          {LEGAL_NAV.map((item) => {
            const active = item.href === activePath;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={
                  active
                    ? "rounded-[8px] border border-[#104bff]/30 bg-[#104bff]/[0.08] px-3 py-1.5 text-[12px] font-semibold text-[#104bff]"
                    : "rounded-[8px] border border-[#e4e4e7] bg-white px-3 py-1.5 text-[12px] font-medium text-[#52525b] transition hover:border-[#d4d4d8] hover:text-[#18181b]"
                }
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <article className="overflow-hidden rounded-[20px] border border-[#e4e4e7] bg-white shadow-[0_10px_35px_-25px_rgba(9,9,11,0.12)]">
          <div className="border-b border-[#eceef2] bg-[#fafbfc] px-6 py-7 sm:px-10 sm:py-9">
            <div className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#104bff]">
              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.8} />
              {eyebrow}
            </div>
            <h1 className="mt-2 text-[28px] font-semibold leading-tight tracking-[-0.03em] text-[#09090b] sm:text-[36px]">
              {title}
            </h1>
            <p className="mt-2.5 max-w-[680px] text-[14.5px] leading-relaxed text-[#52525b]">
              {subtitle}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3 font-mono text-[11px] text-[#71717a]">
              <span>Effective Date: {lastUpdated}</span>
              <span>·</span>
              <span>Platform: https://thi-skills.com</span>
              <span>·</span>
              <span>Entity: THI Skills (India)</span>
            </div>
          </div>

          <div className="space-y-7 px-6 py-8 text-[14px] leading-[1.75] text-[#3f3f46] sm:px-10 sm:py-10">
            {children}
          </div>
        </article>
      </main>

      {/* Consistent Compliance Footer */}
      <footer className="border-t border-[#e4e4e7] bg-white py-8">
        <div className="mx-auto flex max-w-[980px] flex-col items-start justify-between gap-4 px-4 text-[12.5px] text-[#71717a] sm:flex-row sm:items-center sm:px-6">
          <span>© 2026 THI Skills — Part of the THI Ecosystem</span>
          <div className="flex flex-wrap items-center gap-4">
            {LEGAL_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="transition hover:text-[#18181b]"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
