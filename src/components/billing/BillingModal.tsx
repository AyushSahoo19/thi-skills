"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  CreditCard,
  Crown,
  Loader2,
  Receipt,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { launchRazorpayCheckout } from "@/lib/razorpay-client";
import type { BillingSummaryDTO, PaidPlanTier } from "@/lib/billing";
import { cn } from "@/lib/utils";

export function BillingModal({
  open,
  billing,
  onClose,
  onBillingUpdated,
}: {
  open: boolean;
  billing: BillingSummaryDTO | null;
  onClose: () => void;
  onBillingUpdated: (next: BillingSummaryDTO) => void;
}) {
  const [busyTier, setBusyTier] = useState<PaidPlanTier | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!open) return null;

  const currentTier = billing?.planTier ?? "free";
  const used = billing?.skillMapsUsed ?? 0;
  const limit = billing?.skillMapsLimit ?? 10;
  const isUnlimited = billing?.skillMapsLimit === null;
  const pct = isUnlimited
    ? 100
    : Math.min(100, Math.round((used / Math.max(1, limit)) * 100));

  async function handleUpgrade(tier: PaidPlanTier) {
    setError(null);
    setSuccessMsg(null);
    setBusyTier(tier);
    try {
      const result = await launchRazorpayCheckout(tier);
      if (result.ok && result.billing) {
        onBillingUpdated(result.billing);
        setSuccessMsg(
          `Payment verified! Your ${result.billing.planName} plan is now active.`
        );
      } else if (!result.cancelled && result.error) {
        setError(result.error);
      }
    } finally {
      setBusyTier(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090b]/45 p-3 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="billing-modal-title"
    >
      <div className="studio-panel max-h-[92vh] w-full max-w-[680px] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#eceef2] px-5 py-4 sm:px-6">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#104bff]">
              <CreditCard className="h-3.5 w-3.5" strokeWidth={1.8} />
              THI SKILLS BILLING &amp; PLAN QUOTA
              {billing?.razorpayMode === "test" && (
                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] text-amber-800">
                  TEST MODE
                </span>
              )}
            </div>
            <h2
              id="billing-modal-title"
              className="mt-1 text-[18px] font-semibold tracking-[-0.025em] text-[#09090b]"
            >
              Manage Plan &amp; AI Skill Map Quota
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e4e4e7] text-[#52525b] transition hover:bg-[#f4f4f6]"
            aria-label="Close billing dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 px-5 py-5 sm:px-6">
          {/* Active Plan & Live Quota Summary */}
          <div className="rounded-[14px] border border-[#e4e4e7] bg-[#fafbfc] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-semibold",
                    currentTier === "yearly_career"
                      ? "bg-[#104bff] text-white"
                      : currentTier === "pro_monthly"
                        ? "bg-[#104bff]/15 text-[#104bff]"
                        : "bg-[#e4e4e7] text-[#3f3f46]"
                  )}
                >
                  {currentTier !== "free" && <Crown className="h-3 w-3" />}
                  {billing?.planName ?? "Free Starter"}
                </span>
                {billing?.currentPeriodEnd && currentTier !== "free" && (
                  <span className="font-mono text-[10.5px] text-[#71717a]">
                    Active until{" "}
                    {new Date(billing.currentPeriodEnd).toLocaleDateString(
                      "en-IN",
                      { day: "numeric", month: "short", year: "numeric" }
                    )}
                  </span>
                )}
              </div>
              <span className="font-mono text-[11.5px] font-semibold text-[#18181b]">
                {isUnlimited
                  ? `${used} generated · Unlimited`
                  : `${used} / ${limit} skill maps used (${billing?.limitScope === "monthly" ? "this month" : "free tier"})`}
              </span>
            </div>

            <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-[#e4e4e7]">
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  !isUnlimited && pct >= 90
                    ? "bg-[#c2372b]"
                    : isUnlimited
                      ? "bg-[#1f9e68]"
                      : "bg-[#104bff]"
                )}
                style={{ width: `${Math.max(4, pct)}%` }}
              />
            </div>

            {!isUnlimited && billing && billing.skillMapsRemaining === 0 && (
              <p className="mt-2 text-[12px] font-medium text-[#c2372b]">
                You have reached your current generation quota. Upgrade below to
                unlock up to 100/month or unlimited skill blueprints immediately.
              </p>
            )}
          </div>

          {successMsg && (
            <div className="flex items-start gap-2 rounded-[10px] border border-[#1f9e68]/30 bg-[#f2fbf7] px-3.5 py-2.5 text-[12.5px] text-[#166534]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1f9e68]" />
              <span>{successMsg}</span>
            </div>
          )}

          {error && (
            <div className="rounded-[10px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-[12.5px] text-red-700">
              {error}
            </div>
          )}

          {/* Paid Upgrade Cards */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {/* Pro Monthly */}
            <div
              className={cn(
                "flex flex-col justify-between rounded-[14px] border p-4",
                currentTier === "pro_monthly"
                  ? "border-[#104bff] bg-[#f5f8ff]"
                  : "border-[#e4e4e7] bg-white"
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[14.5px] font-semibold text-[#09090b]">
                    Pro Monthly
                  </span>
                  <span className="rounded-full bg-[#104bff]/10 px-2 py-0.5 font-mono text-[9.5px] font-semibold text-[#104bff]">
                    POPULAR
                  </span>
                </div>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-[28px] font-semibold tracking-[-0.03em] text-[#09090b]">
                    ₹299
                  </span>
                  <span className="text-[12px] text-[#71717a]">/ 30 days</span>
                </div>
                <ul className="mt-3 space-y-1.5 text-[12px] text-[#3f3f46]">
                  {[
                    "100 custom AI skill maps / month",
                    "Extended Gemini 3.5 AI Copilot tutoring",
                    "Upcoming Job Trends & ATS Resume access",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-1.5">
                      <Check
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#104bff]"
                        strokeWidth={2}
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={busyTier !== null}
                onClick={() => handleUpgrade("pro_monthly")}
                className="mt-4 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[9px] bg-[#18181b] text-[12.5px] font-semibold text-white transition hover:bg-[#104bff] disabled:opacity-60"
              >
                {busyTier === "pro_monthly" ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Opening Razorpay…
                  </>
                ) : currentTier === "pro_monthly" ? (
                  "Extend Pro (+30 days) — ₹299"
                ) : (
                  "Pay ₹299 via UPI / Card"
                )}
              </button>
            </div>

            {/* Yearly Career Pass */}
            <div
              className={cn(
                "flex flex-col justify-between rounded-[14px] border-2 p-4",
                currentTier === "yearly_career"
                  ? "border-[#1f9e68] bg-[#f2fbf7]"
                  : "border-[#104bff] bg-[#fafcff]"
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[14.5px] font-semibold text-[#09090b]">
                    Yearly Career Pass
                  </span>
                  <span className="rounded-full bg-[#104bff] px-2 py-0.5 font-mono text-[9.5px] font-semibold text-white">
                    SAVE 30%
                  </span>
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-[28px] font-semibold tracking-[-0.03em] text-[#09090b]">
                    ₹2,499
                  </span>
                  <span className="text-[12px] text-[#71717a]">/ year</span>
                  <span className="ml-auto rounded-full bg-[#1f9e68]/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#16794a]">
                    ₹208/mo
                  </span>
                </div>
                <ul className="mt-3 space-y-1.5 text-[12px] text-[#18181b]">
                  {[
                    "Unlimited AI skill maps & Copilot chats",
                    "Full Project Manager & public portfolio",
                    "Early access to Startups/Agencies direct apply",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-1.5">
                      <Sparkles
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#104bff]"
                        strokeWidth={1.9}
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={busyTier !== null}
                onClick={() => handleUpgrade("yearly_career")}
                className="mt-4 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[9px] bg-[#104bff] text-[12.5px] font-semibold text-white shadow-[0_6px_18px_-6px_rgba(16,75,255,0.5)] transition hover:bg-[#0a3ee0] disabled:opacity-60"
              >
                {busyTier === "yearly_career" ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Opening Razorpay…
                  </>
                ) : currentTier === "yearly_career" ? (
                  "Extend Yearly (+1 yr) — ₹2,499"
                ) : (
                  "Pay ₹2,499 via UPI / Card"
                )}
              </button>
            </div>
          </div>

          {/* Recent Payment Receipts */}
          {billing && billing.recentOrders.length > 0 && (
            <div className="rounded-[12px] border border-[#eceef2] bg-white p-3.5">
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#71717a]">
                <Receipt className="h-3.5 w-3.5" />
                Recent Payments
              </div>
              <div className="mt-2 divide-y divide-[#f4f4f6] text-[12px]">
                {billing.recentOrders.slice(0, 4).map((ord) => (
                  <div
                    key={ord.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2"
                  >
                    <div>
                      <span className="font-medium text-[#18181b]">
                        {ord.planTier === "yearly_career"
                          ? "Yearly Career Pass"
                          : "Pro Monthly"}
                      </span>
                      <span className="ml-2 font-mono text-[10.5px] text-[#71717a]">
                        {ord.razorpayPaymentId || ord.razorpayOrderId}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-[#18181b]">
                        ₹{ord.amountInr}
                      </span>
                      <span
                        className={cn(
                          "rounded px-1.5 py-0.5 font-mono text-[9.5px] uppercase",
                          ord.status === "paid"
                            ? "bg-[#e8f8f0] text-[#16794a]"
                            : ord.status === "failed"
                              ? "bg-red-50 text-red-700"
                              : "bg-[#f4f4f6] text-[#52525b]"
                        )}
                      >
                        {ord.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Trust Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#f0f0f3] pt-3 text-[11px] text-[#71717a]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#1f9e68]" />
              Secured by Razorpay · UPI, GPay, PhonePe, Cards &amp; Netbanking
            </span>
            <div className="flex items-center gap-3">
              <Link href="/refund" className="hover:text-[#18181b] underline">
                Refund Policy
              </Link>
              <Link href="/terms" className="hover:text-[#18181b] underline">
                Terms
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
