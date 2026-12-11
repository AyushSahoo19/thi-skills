"use client";

import { useState } from "react";
import { Crown, Loader2, Sparkles, X } from "lucide-react";
import type { BillingSummaryDTO } from "@/lib/billing";
import {
  LEARNING_PURPOSES,
  type LearningPurposeId,
  type SkillBlueprintDTO,
  type SkillSummaryDTO,
} from "@/lib/types";
import { cn } from "@/lib/utils";

const QUICK_SUGGESTIONS = [
  "Rust Systems Engineering",
  "Quantitative Finance",
  "Cybersecurity & Ethical Hacking",
  "iOS App Development",
  "Digital Marketing & Growth",
  "Product Management",
];

const LEVELS = [
  "Complete Beginner",
  "Some Basics",
  "Switching from Adjacent Role",
] as const;

export function GenerateSkillModal({
  open,
  billing = null,
  onClose,
  onOpenBilling,
  onCreated,
}: {
  open: boolean;
  billing?: BillingSummaryDTO | null;
  onClose: () => void;
  onOpenBilling?: () => void;
  onCreated: (payload: {
    blueprint: SkillBlueprintDTO;
    skills: SkillSummaryDTO[];
    billing?: BillingSummaryDTO | null;
  }) => void;
}) {
  const [skillName, setSkillName] = useState("");
  const [experienceLevel, setExperienceLevel] =
    useState<(typeof LEVELS)[number]>("Complete Beginner");
  const [purpose, setPurpose] = useState<LearningPurposeId>("mental-map");
  const [customGoal, setCustomGoal] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quotaBlocked, setQuotaBlocked] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!skillName.trim() || isGenerating) return;
    setIsGenerating(true);
    setError(null);
    setQuotaBlocked(false);

    try {
      const res = await fetch("/api/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          skillName: skillName.trim(),
          experienceLevel,
          purpose,
          customGoal: customGoal.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        if (errData.code === "QUOTA_EXCEEDED") {
          setQuotaBlocked(true);
        }
        throw new Error(errData.error || "Failed to generate skill roadmap");
      }
      const data = await res.json();
      onCreated({
        blueprint: data.blueprint,
        skills: data.skills,
        billing: data.billing ?? null,
      });
      setSkillName("");
      setCustomGoal("");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generation failed");
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090b]/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gen-skill-title"
    >
      <div className="studio-panel max-h-[92vh] w-full max-w-[560px] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 border-b border-[#eceef2] px-6 py-4">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#104bff]">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.8} />
              UNIVERSAL AGENTIC BLUEPRINT GENERATOR
            </div>
            <h2
              id="gen-skill-title"
              className="mt-1 text-[18px] font-semibold tracking-[-0.025em] text-[#18181b]"
            >
              Map Any Skill or Career Role
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e4e4e7] text-[#52525b] hover:bg-[#f4f4f6]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {billing && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[#e4e4e7] bg-[#fafbfc] px-3.5 py-2 text-[11.5px]">
              <div className="flex items-center gap-1.5 text-[#3f3f46]">
                <Crown className="h-3.5 w-3.5 text-[#104bff]" />
                <span className="font-semibold text-[#18181b]">
                  {billing.planName}
                </span>
                <span className="text-[#a1a1aa]">·</span>
                <span className="font-mono text-[11px] text-[#52525b]">
                  {billing.skillMapsLimit === null
                    ? "Unlimited skill maps"
                    : `${billing.skillMapsRemaining ?? 0} of ${billing.skillMapsLimit} remaining`}
                </span>
              </div>
              {billing.planTier !== "yearly_career" && onOpenBilling && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenBilling();
                  }}
                  className="font-mono text-[10.5px] font-semibold text-[#104bff] hover:underline"
                >
                  Upgrade →
                </button>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="skill-name-input"
              className="block text-[12.5px] font-semibold text-[#18181b]"
            >
              1. Skill or Career Role
            </label>
            <input
              id="skill-name-input"
              type="text"
              required
              maxLength={85}
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              placeholder="e.g., Rust Systems Engineering, Quantitative Finance, Product Management…"
              className="mt-1.5 h-10 w-full rounded-[10px] border border-[#e4e4e7] bg-[#f8f9fa] px-3.5 text-[13px] text-[#18181b] focus:border-[#104bff] focus:bg-white focus:outline-none"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_SUGGESTIONS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setSkillName(chip)}
                  className="rounded-full border border-[#e4e4e7] bg-white px-2.5 py-1 text-[11px] font-medium text-[#52525b] transition hover:border-[#104bff] hover:text-[#104bff]"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-[12.5px] font-semibold text-[#18181b]">
              2. Current Experience Level
            </span>
            <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setExperienceLevel(lvl)}
                  className={cn(
                    "rounded-[10px] border px-3 py-2 text-left text-[12px] font-medium transition",
                    experienceLevel === lvl
                      ? "border-[#104bff] bg-[#104bff]/[0.06] text-[#104bff]"
                      : "border-[#e4e4e7] bg-white text-[#52525b] hover:bg-[#f8f9fa]"
                  )}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="purpose-select-modal"
              className="block text-[12.5px] font-semibold text-[#18181b]"
            >
              3. Primary Purpose of Learning
            </label>
            <select
              id="purpose-select-modal"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value as LearningPurposeId)}
              className="mt-1.5 h-10 w-full rounded-[10px] border border-[#e4e4e7] bg-[#f8f9fa] px-3 text-[13px] font-medium text-[#18181b] focus:border-[#104bff] focus:bg-white focus:outline-none"
            >
              {LEARNING_PURPOSES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="custom-goal-input"
              className="block text-[12.5px] font-semibold text-[#18181b]"
            >
              4. Optional Context / Target Outcome
            </label>
            <input
              id="custom-goal-input"
              type="text"
              maxLength={250}
              value={customGoal}
              onChange={(e) => setCustomGoal(e.target.value)}
              placeholder="e.g., Land an L4 backend role in 4 months or build a trading prototype"
              className="mt-1.5 h-10 w-full rounded-[10px] border border-[#e4e4e7] bg-[#f8f9fa] px-3.5 text-[13px] text-[#18181b] focus:border-[#104bff] focus:bg-white focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-[9px] bg-[#fbebe8] px-3 py-2.5 text-[12px] text-[#c2372b]">
              <div>{error}</div>
              {quotaBlocked && onOpenBilling && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenBilling();
                  }}
                  className="mt-2 inline-flex h-7 items-center gap-1 rounded-[7px] bg-[#104bff] px-3 text-[11.5px] font-semibold text-white transition hover:bg-[#0a3ee0]"
                >
                  <Crown className="h-3 w-3" />
                  Upgrade Plan (from ₹299/mo) →
                </button>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-[#f0f0f3] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-[9px] border border-[#e4e4e7] bg-white px-4 text-[12.5px] font-medium text-[#52525b] hover:bg-[#f4f4f6]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isGenerating || !skillName.trim()}
              className="inline-flex h-9 items-center gap-2 rounded-[9px] bg-[#104bff] px-4 text-[12.5px] font-medium text-white shadow-[0_1px_4px_rgba(16,75,255,0.3)] transition hover:bg-[#0a3ee0] disabled:opacity-50"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Synthesizing Phased Atlas…
                </>
              ) : (
                <>Generate &amp; Save to DB →</>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
