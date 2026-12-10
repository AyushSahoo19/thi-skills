"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookMarked,
  Check,
  CheckCircle2,
  Eye,
  FileText,
  GitBranch,
  GraduationCap,
  Layers,
  ListChecks,
  LockOpen,
  MessageSquareText,
  RotateCcw,
  Route,
  Sparkles,
  Wrench,
} from "lucide-react";
import { MasterArchitectureCard } from "@/components/workspace/MasterArchitectureCard";
import { DomainExplorerSection } from "@/components/workspace/DomainExplorerSection";
import {
  computeBlueprintProgress,
  getPurposeMeta,
} from "@/lib/recommendation-engine";
import {
  TONE_CLASSES,
  type AccentTone,
  type SkillBlueprintDTO,
} from "@/lib/types";
import { cn } from "@/lib/utils";

export type BlueprintSubFilter =
  | "all"
  | "layers-phases"
  | "domain-explorer";

function getPhaseLinkedResources(
  blueprint: SkillBlueprintDTO,
  phaseIdx: number
) {
  const numStr = `0${phaseIdx + 1}`;
  const altStr = `Phase ${phaseIdx + 1}`;
  return blueprint.resources.filter((r) => {
    const p = r.phase.toLowerCase();
    return (
      p.includes(`phase ${numStr}`) ||
      p.includes(altStr.toLowerCase()) ||
      p.includes(`0${phaseIdx + 1}`)
    );
  });
}

export function VisualMapSection({
  blueprint,
  focusedPhaseKey,
  focusedLayerNum = null,
  onToggleModule,
  onResetProgress,
  onAskAiAboutPhase,
  onOpenCourseEngine,
}: {
  blueprint: SkillBlueprintDTO;
  focusedPhaseKey: string | null;
  focusedLayerNum?: number | null;
  onToggleModule: (moduleId: string, nextCompleted: boolean) => Promise<void>;
  onResetProgress: () => Promise<void>;
  onAskAiAboutPhase: (phaseIndex: number, phaseTitle: string) => void;
  onOpenCourseEngine: () => void;
}) {
  const [subFilter, setSubFilter] = useState<BlueprintSubFilter>("all");
  const [activePhaseKey, setActivePhaseKey] = useState<string>(
    focusedPhaseKey ?? blueprint.phases[0]?.phaseKey ?? ""
  );

  // Reset active phase cleanly when switching skills
  useEffect(() => {
    if (
      !blueprint.phases.some((p) => p.phaseKey === activePhaseKey) &&
      blueprint.phases[0]
    ) {
      setActivePhaseKey(blueprint.phases[0].phaseKey);
    }
  }, [blueprint.id, blueprint.phases, activePhaseKey]);

  // Switch to and scroll cleanly to any phase clicked from sidebar, tier stack, or Flow Explainer
  useEffect(() => {
    if (focusedPhaseKey) {
      setSubFilter((prev) => (prev === "domain-explorer" ? "all" : prev));
      setActivePhaseKey(focusedPhaseKey);
      setTimeout(() => {
        const el = document.getElementById("blueprint-phases-workspace");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 70);
    }
  }, [focusedPhaseKey]);

  useEffect(() => {
    if (focusedLayerNum != null) {
      setSubFilter((prev) => (prev === "domain-explorer" ? "all" : prev));
    }
  }, [focusedLayerNum]);

  const progress = useMemo(
    () => computeBlueprintProgress(blueprint),
    [blueprint]
  );

  const purposeMeta = getPurposeMeta(blueprint.selectedPurpose);
  const activeTriad =
    blueprint.purposeTriads[blueprint.selectedPurpose] ??
    blueprint.purposeTriads["mental-map"];

  const activePhaseIdx = Math.max(
    0,
    blueprint.phases.findIndex((p) => p.phaseKey === activePhaseKey)
  );
  const activePhase = blueprint.phases[activePhaseIdx] ?? blueprint.phases[0];
  const activePhaseProg = activePhase
    ? progress.phaseProgress[activePhase.id] ?? {
        done: 0,
        total: activePhase.modules.length,
        pct: 0,
        isComplete: false,
      }
    : { done: 0, total: 0, pct: 0, isComplete: false };

  const activePhaseTone = activePhase
    ? TONE_CLASSES[activePhase.color as AccentTone] ?? TONE_CLASSES.cobalt
    : TONE_CLASSES.cobalt;

  const activeLinkedResources = activePhase
    ? getPhaseLinkedResources(blueprint, activePhaseIdx)
    : [];

  function jumpToPhaseTab(phaseKey: string) {
    setSubFilter((prev) => (prev === "domain-explorer" ? "all" : prev));
    setActivePhaseKey(phaseKey);
    setTimeout(() => {
      const el = document.getElementById("blueprint-phases-workspace");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }

  return (
    <div className="space-y-5">
      {/* SINGLE UNIFIED SUB-FILTER UNDER VISUAL BLUEPRINT */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#e6e7ec] bg-[#f8f9fb] px-3.5 py-2">
        <div className="segmented-track inline-flex items-center">
          {(
            [
              { id: "all", label: "Complete Blueprint", icon: Layers },
              {
                id: "layers-phases",
                label: "Layers & Phased Breakdown",
                icon: ListChecks,
              },
              {
                id: "domain-explorer",
                label: "Domain Explorer & Courses",
                icon: GitBranch,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = subFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSubFilter(item.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-[12px] font-medium transition",
                  active
                    ? "bg-white font-semibold text-[#104bff] shadow-[0_1px_3px_rgba(15,23,42,0.08)] ring-1 ring-black/[0.04]"
                    : "text-[#5f5f68] hover:text-[#18181b]"
                )}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 font-mono text-[11px] text-[#5f5f68]">
          <span>
            {progress.completedPhases}/{progress.totalPhases} Phases
          </span>
          <span className="text-[#d4d4d8]">·</span>
          <span>
            {progress.completedModules}/{progress.totalModules} Topics (
            {progress.overallPct}%)
          </span>
        </div>
      </div>

      {/* ================================================================= */}
      {/* PART A: STARTING TRIAD + 5-TIER LAYERS + TABBED PHASE STUDIO      */}
      {/* ================================================================= */}
      {(subFilter === "all" || subFilter === "layers-phases") && (
        <div className="space-y-5">
          {/* 1. Compact Purpose-Tailored Starting Triad */}
          {activeTriad && (
            <section className="atlas-card p-4 sm:p-5">
              <div className="mb-3 flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#104bff]">
                  STARTING TRIAD · TAILORED FOR{" "}
                  {purposeMeta.shortLabel.toUpperCase()}
                </div>
                <span className="text-[12px] text-[#71717a]">
                  {activeTriad.note}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {[
                  activeTriad.course,
                  activeTriad.book,
                  activeTriad.visual,
                ].map((card) => {
                  const tone =
                    TONE_CLASSES[card.color as AccentTone] ??
                    TONE_CLASSES.cobalt;
                  return (
                    <a
                      key={card.role}
                      href={card.url}
                      target="_blank"
                      rel="noreferrer"
                      className="group flex flex-col justify-between rounded-[12px] border border-[#e6e7ec] bg-[#fafbfc] p-3.5 transition hover:border-[#104bff]/40 hover:bg-white hover:shadow-[0_4px_14px_rgba(15,23,42,0.05)]"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={cn(
                              "rounded-md border px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-wider",
                              tone.badge
                            )}
                          >
                            {card.role}
                          </span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-[#a1a1aa] transition group-hover:text-[#104bff]" />
                        </div>
                        <div className="mt-2 text-[13.5px] font-semibold leading-snug text-[#18181b] group-hover:text-[#104bff]">
                          {card.title}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#71717a]">
                          {card.provider}
                        </div>
                        <p className="mt-1.5 text-[12px] leading-relaxed text-[#52525b]">
                          {card.why}
                        </p>
                      </div>
                    </a>
                  );
                })}
              </div>
            </section>
          )}

          {/* 2. Master Reference Architecture (5 Tiers, 15 Isometric Layers) */}
          <MasterArchitectureCard
            blueprint={blueprint}
            focusedLayerNum={focusedLayerNum}
            onJumpToPhase={jumpToPhaseTab}
          />

          {/* 3. PREMIUM SECTION-BASED PHASE STUDIO WITH TOP PHASE 1..N BUTTONS */}
          {activePhase && (
            <section
              id="blueprint-phases-workspace"
              className="atlas-card scroll-mt-20 overflow-hidden"
            >
              {/* Top Sequence Philosophy Strip */}
              <div className="blueprint-subtle-grid border-b border-[#eceef2] px-5 py-4">
                <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#104bff]">
                      <Route className="h-3.5 w-3.5" strokeWidth={1.8} />
                      SEQUENCED PHASE BLUEPRINT · SELECT A PHASE
                    </div>
                    <p className="font-mono text-[11.5px] font-medium text-[#18181b]">
                      {blueprint.sequencePhilosophy.formula}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={onResetProgress}
                      className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[#e4e4e7] bg-white px-2.5 text-[11.5px] font-medium text-[#5f5f68] transition hover:bg-[#fbebe8] hover:text-[#c2372b]"
                      title="Reset all checked topics for this skill"
                    >
                      <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.7} />
                      Reset All
                    </button>
                  </div>
                </div>

                {/* HORIZONTAL PHASE 1, PHASE 2, ... BUTTON BAR AT THE TOP */}
                <div
                  role="tablist"
                  aria-label="Select learning phase"
                  className="no-scrollbar mt-4 flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
                >
                  {blueprint.phases.map((ph, idx) => {
                    const selected = ph.phaseKey === activePhase.phaseKey;
                    const pProg = progress.phaseProgress[ph.id] ?? {
                      done: 0,
                      total: ph.modules.length,
                      pct: 0,
                      isComplete: false,
                    };
                    const pTone =
                      TONE_CLASSES[ph.color as AccentTone] ??
                      TONE_CLASSES.cobalt;

                    return (
                      <button
                        key={ph.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setActivePhaseKey(ph.phaseKey)}
                        className={cn(
                          "group inline-flex shrink-0 whitespace-nowrap items-center gap-2 rounded-[10px] border px-3 py-2 text-left transition-all",
                          selected
                            ? "border-[#104bff] bg-[#104bff] text-white shadow-[0_3px_12px_rgba(16,75,255,0.28)]"
                            : pProg.isComplete
                              ? "border-[#1f9e68]/35 bg-[#f2fbf6] text-[#16794a] hover:border-[#1f9e68]"
                              : "border-[#e4e4e7] bg-white text-[#3f3f46] hover:border-[#104bff]/40 hover:text-[#104bff]"
                        )}
                      >
                        <span
                          className={cn(
                            "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-[10px] font-bold",
                            selected
                              ? "bg-white/20 text-white"
                              : pProg.isComplete
                                ? "bg-[#1f9e68] text-white"
                                : pTone.badge
                          )}
                        >
                          {pProg.isComplete ? (
                            <Check className="h-3 w-3" strokeWidth={2.5} />
                          ) : (
                            idx + 1
                          )}
                        </span>
                        <span className="text-[12.5px] font-semibold">
                          Phase {idx + 1}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-1.5 py-0.2 font-mono text-[10px]",
                            selected
                              ? "bg-white/20 text-white"
                              : "bg-[#f4f4f6] text-[#71717a]"
                          )}
                        >
                          {pProg.done}/{pProg.total}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* ========================================================= */}
              {/* ENHANCED SECTION-BASED PHASE TEMPLATE BODY                */}
              {/* ========================================================= */}
              <div className="space-y-6 bg-[#fafbfc] p-5 sm:p-6">
                {/* SECTION 1: PHASE OVERVIEW HERO CARD */}
                <div className="rounded-[15px] border border-[#e6e7ec] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            "rounded-md border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider",
                            activePhaseTone.badge
                          )}
                        >
                          {activePhase.stageTag}
                        </span>
                        <span className="rounded-md bg-[#f4f4f6] px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-[#52525b]">
                          Duration: {activePhase.duration}
                        </span>
                        <span className="rounded-md bg-[#104bff]/[0.07] px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-[#104bff]">
                          {activePhase.modules.length} Core Subjects
                        </span>
                      </div>

                      <h3 className="text-[21px] font-semibold tracking-[-0.03em] text-[#09090b] sm:text-[23px]">
                        Phase 0{activePhaseIdx + 1}: {activePhase.title}
                      </h3>
                      <p className="text-[13px] text-[#5f5f68]">
                        {activePhase.syllabusLabel}
                      </p>
                    </div>

                    {/* Phase Navigation + AI Tutor Action */}
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onAskAiAboutPhase(
                            activePhaseIdx + 1,
                            activePhase.title
                          )
                        }
                        className="inline-flex h-8 items-center gap-1.5 rounded-[9px] bg-[#6a4cf5]/[0.1] px-3 text-[12px] font-medium text-[#6a4cf5] transition hover:bg-[#6a4cf5] hover:text-white"
                      >
                        <MessageSquareText
                          className="h-3.5 w-3.5"
                          strokeWidth={1.8}
                        />
                        Ask AI Tutor
                      </button>

                      <div className="inline-flex items-center rounded-[9px] border border-[#e4e4e7] bg-[#f8f9fa] p-0.5">
                        <button
                          type="button"
                          disabled={activePhaseIdx === 0}
                          onClick={() =>
                            setActivePhaseKey(
                              blueprint.phases[activePhaseIdx - 1].phaseKey
                            )
                          }
                          className="inline-flex h-7 items-center gap-1 rounded-[7px] px-2 text-[11.5px] font-medium text-[#3f3f46] transition hover:bg-white disabled:opacity-35"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                          Prev
                        </button>
                        <button
                          type="button"
                          disabled={
                            activePhaseIdx >= blueprint.phases.length - 1
                          }
                          onClick={() =>
                            setActivePhaseKey(
                              blueprint.phases[activePhaseIdx + 1].phaseKey
                            )
                          }
                          className="inline-flex h-7 items-center gap-1 rounded-[7px] px-2 text-[11.5px] font-medium text-[#3f3f46] transition hover:bg-white disabled:opacity-35"
                        >
                          Next
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Clean Phase Progress Bar */}
                  <div className="mt-4 flex items-center gap-3 border-t border-[#f0f0f3] pt-4">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#eceef2]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${activePhaseProg.pct}%`,
                          backgroundColor: activePhaseProg.isComplete
                            ? "#1f9e68"
                            : "#104bff",
                        }}
                      />
                    </div>
                    <span className="shrink-0 font-mono text-[11.5px] font-semibold text-[#18181b]">
                      {activePhaseProg.done}/{activePhaseProg.total} mastered (
                      {activePhaseProg.pct}%)
                    </span>
                  </div>
                </div>

                {/* SECTION 2: SEQUENCE RATIONALE (UNLOCK + WHY NOT SKIP) */}
                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                  <div className="rounded-[14px] border border-[#e6e7ec] bg-white p-4">
                    <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#104bff]">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[#104bff]/10">
                        <LockOpen className="h-3.5 w-3.5" strokeWidth={1.8} />
                      </span>
                      01 · What Unlocks This Phase
                    </div>
                    <p className="mt-2 text-[13px] leading-relaxed text-[#3f3f46]">
                      {activePhase.prerequisiteFrom}
                    </p>
                  </div>

                  <div className="rounded-[14px] border border-[#f2e2c8] bg-[#fffaf2] p-4">
                    <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#b45309]">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[#d97706]/12">
                        <AlertTriangle
                          className="h-3.5 w-3.5"
                          strokeWidth={1.8}
                        />
                      </span>
                      02 · Why You Must Not Skip It
                    </div>
                    <p className="mt-2 text-[13px] leading-relaxed text-[#52525b]">
                      {activePhase.whyNotSkip}
                    </p>
                  </div>
                </div>

                {/* SECTION 3: PHASE LEARNING TRIAD (3 PREMIUM CARDS) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#5f5f68]">
                      SECTION A · CORE LEARNING TRIAD FOR PHASE 0
                      {activePhaseIdx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={onOpenCourseEngine}
                      className="font-mono text-[10.5px] font-medium text-[#104bff] hover:underline"
                    >
                      Compare all courses →
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <a
                      href={activePhase.pairedResources.course.url}
                      target="_blank"
                      rel="noreferrer"
                      className="group flex flex-col justify-between rounded-[14px] border border-[#104bff]/20 bg-white p-4 transition hover:border-[#104bff] hover:shadow-[0_6px_18px_rgba(16,75,255,0.08)]"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 rounded-md bg-[#104bff]/[0.08] px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#104bff]">
                            <GraduationCap
                              className="h-3.5 w-3.5"
                              strokeWidth={1.8}
                            />
                            Primary Course
                          </span>
                          <ArrowUpRight className="h-4 w-4 text-[#a1a1aa] transition group-hover:text-[#104bff]" />
                        </div>
                        <div className="mt-3 text-[14px] font-semibold leading-snug text-[#18181b] group-hover:text-[#104bff]">
                          {activePhase.pairedResources.course.title}
                        </div>
                        <div className="mt-1 text-[12px] text-[#71717a]">
                          {activePhase.pairedResources.course.platform ||
                            "Structured Course"}
                        </div>
                      </div>
                    </a>

                    <a
                      href={activePhase.pairedResources.book.url}
                      target="_blank"
                      rel="noreferrer"
                      className="group flex flex-col justify-between rounded-[14px] border border-[#6a4cf5]/20 bg-white p-4 transition hover:border-[#6a4cf5] hover:shadow-[0_6px_18px_rgba(106,76,245,0.08)]"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 rounded-md bg-[#6a4cf5]/[0.09] px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#6a4cf5]">
                            <BookMarked
                              className="h-3.5 w-3.5"
                              strokeWidth={1.8}
                            />
                            Canonical Book
                          </span>
                          <ArrowUpRight className="h-4 w-4 text-[#a1a1aa] transition group-hover:text-[#6a4cf5]" />
                        </div>
                        <div className="mt-3 text-[14px] font-semibold leading-snug text-[#18181b] group-hover:text-[#6a4cf5]">
                          {activePhase.pairedResources.book.title}
                        </div>
                        <div className="mt-1 text-[12px] text-[#71717a]">
                          {activePhase.pairedResources.book.author ||
                            "Canonical Reference"}
                        </div>
                      </div>
                    </a>

                    <a
                      href={activePhase.pairedResources.visual.url}
                      target="_blank"
                      rel="noreferrer"
                      className="group flex flex-col justify-between rounded-[14px] border border-[#0d9488]/20 bg-white p-4 transition hover:border-[#0d9488] hover:shadow-[0_6px_18px_rgba(13,148,136,0.08)]"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 rounded-md bg-[#0d9488]/[0.09] px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#0f766e]">
                            <Eye className="h-3.5 w-3.5" strokeWidth={1.8} />
                            Visual Companion
                          </span>
                          <ArrowUpRight className="h-4 w-4 text-[#a1a1aa] transition group-hover:text-[#0f766e]" />
                        </div>
                        <div className="mt-3 text-[14px] font-semibold leading-snug text-[#18181b] group-hover:text-[#0f766e]">
                          {activePhase.pairedResources.visual.title}
                        </div>
                        <div className="mt-1 text-[12px] text-[#71717a]">
                          {activePhase.pairedResources.visual.platform ||
                            "Interactive Sandbox"}
                        </div>
                      </div>
                    </a>
                  </div>
                </div>

                {/* SECTION 4: TOPICS & SUBJECTS SYLLABUS CARD GRID */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#5f5f68]">
                      SECTION B · TOPICS &amp; SUBJECTS BREAKDOWN (
                      {activePhase.modules.length} MODULES)
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[#16794a]">
                      <Sparkles className="h-3 w-3" />
                      Check off topics as you master them (auto-saved to DB)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {activePhase.modules.map((mod) => (
                      <label
                        key={mod.id}
                        className={cn(
                          "group flex cursor-pointer items-start gap-3.5 rounded-[14px] border p-4 transition-all",
                          mod.completed
                            ? "border-[#1f9e68]/40 bg-[#f4fbf7]"
                            : "border-[#e6e7ec] bg-white hover:border-[#104bff]/35 hover:shadow-[0_3px_12px_rgba(15,23,42,0.04)]"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={mod.completed}
                          onChange={() =>
                            onToggleModule(mod.id, !mod.completed)
                          }
                          className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-[#d4d4d8] accent-[#1f9e68]"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span
                              className={cn(
                                "rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold",
                                mod.completed
                                  ? "bg-[#1f9e68]/15 text-[#16794a]"
                                  : "bg-[#f1f2f5] text-[#52525b]"
                              )}
                            >
                              {mod.code}
                            </span>
                            {mod.completed && (
                              <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[#16794a]">
                                <CheckCircle2 className="h-3 w-3" />
                                Mastered
                              </span>
                            )}
                          </div>
                          <div
                            className={cn(
                              "mt-2 text-[14px] font-semibold leading-snug text-[#18181b]",
                              mod.completed && "text-[#52525b] line-through"
                            )}
                          >
                            {mod.title}
                          </div>
                          <p className="mt-1 text-[12.5px] leading-relaxed text-[#5f5f68]">
                            {mod.concepts}
                          </p>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                {/* SECTION 5: ADDITIONAL LINKED RESOURCES FOR THIS PHASE */}
                {activeLinkedResources.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#5f5f68]">
                      SECTION C · LINKED ECOSYSTEM RESOURCES FOR PHASE 0
                      {activePhaseIdx + 1} ({activeLinkedResources.length})
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                      {activeLinkedResources.map((res) => (
                        <a
                          key={res.id}
                          href={res.url}
                          target="_blank"
                          rel="noreferrer"
                          className="group flex items-center justify-between gap-3 rounded-[12px] border border-[#e6e7ec] bg-white px-3.5 py-3 text-left transition hover:border-[#104bff]/40 hover:shadow-[0_3px_10px_rgba(15,23,42,0.04)]"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#f4f4f6] text-[#52525b] group-hover:bg-[#104bff]/10 group-hover:text-[#104bff]">
                              {res.category === "article" ? (
                                <FileText className="h-4 w-4" />
                              ) : res.category === "project" ? (
                                <Wrench className="h-4 w-4" />
                              ) : res.category === "visual" ? (
                                <Eye className="h-4 w-4" />
                              ) : res.category === "book" ? (
                                <BookMarked className="h-4 w-4" />
                              ) : (
                                <GraduationCap className="h-4 w-4" />
                              )}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate text-[12.5px] font-semibold text-[#18181b] group-hover:text-[#104bff]">
                                {res.title}
                              </div>
                              <div className="font-mono text-[10px] uppercase text-[#71717a]">
                                {res.category} · {res.cost}
                              </div>
                            </div>
                          </div>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#a1a1aa] group-hover:text-[#104bff]" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* PART B: DOMAIN EXPLORER WITH TOP DOMAIN BUTTONS & COURSE COVERAGE */}
      {/* ================================================================= */}
      {(subFilter === "all" || subFilter === "domain-explorer") && (
        <DomainExplorerSection
          blueprint={blueprint}
          onJumpToPhase={jumpToPhaseTab}
          onOpenCourseEngine={onOpenCourseEngine}
        />
      )}
    </div>
  );
}
