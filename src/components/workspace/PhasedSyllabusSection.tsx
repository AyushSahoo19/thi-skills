"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  BookMarked,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  GraduationCap,
  LockOpen,
  MessageSquareText,
  RotateCcw,
  Route,
} from "lucide-react";
import {
  TONE_CLASSES,
  type AccentTone,
  type SkillBlueprintDTO,
} from "@/lib/types";
import { computeBlueprintProgress } from "@/lib/recommendation-engine";
import { cn } from "@/lib/utils";

export function PhasedSyllabusSection({
  blueprint,
  focusedPhaseKey,
  onToggleModule,
  onResetProgress,
  onAskAiAboutPhase,
}: {
  blueprint: SkillBlueprintDTO;
  focusedPhaseKey: string | null;
  onToggleModule: (moduleId: string, nextCompleted: boolean) => Promise<void>;
  onResetProgress: () => Promise<void>;
  onAskAiAboutPhase: (phaseIndex: number, phaseTitle: string) => void;
}) {
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    blueprint.phases.forEach((p, idx) => {
      init[p.phaseKey] = idx < 2;
    });
    return init;
  });

  useEffect(() => {
    if (focusedPhaseKey) {
      setExpandedKeys((prev) => ({ ...prev, [focusedPhaseKey]: true }));
      const el = document.getElementById(`phase-card-${focusedPhaseKey}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  }, [focusedPhaseKey]);

  const progress = computeBlueprintProgress(blueprint);
  const allExpanded = blueprint.phases.every((p) => expandedKeys[p.phaseKey]);

  function toggleAll() {
    const next: Record<string, boolean> = {};
    blueprint.phases.forEach((p) => {
      next[p.phaseKey] = !allExpanded;
    });
    setExpandedKeys(next);
  }

  return (
    <div className="space-y-5">
      {/* Sequence Philosophy Banner */}
      <div className="atlas-card blueprint-subtle-grid p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#104bff]/[0.08] px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#104bff]">
              <Route className="h-3 w-3" strokeWidth={1.8} />
              WHY THIS EXACT SEQUENCE
            </div>
            <p className="font-mono text-[12px] font-medium leading-relaxed text-[#18181b]">
              {blueprint.sequencePhilosophy.formula}
            </p>
            <p className="max-w-3xl text-[13px] leading-relaxed text-[#52525b]">
              {blueprint.sequencePhilosophy.rationale}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={toggleAll}
              className="inline-flex h-8 items-center gap-1.5 rounded-[9px] border border-[#e4e4e7] bg-white px-3 text-[12px] font-medium text-[#18181b] transition hover:bg-[#f4f4f6]"
            >
              {allExpanded ? "Collapse All" : "Expand All Phases"}
            </button>
            <button
              type="button"
              onClick={onResetProgress}
              className="inline-flex h-8 items-center gap-1.5 rounded-[9px] border border-[#e4e4e7] bg-white px-3 text-[12px] font-medium text-[#5f5f68] transition hover:bg-[#fbebe8] hover:text-[#c2372b]"
              title="Clear all checked syllabus modules for this skill"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.7} />
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Phase Cards Stack */}
      <div className="space-y-3.5">
        {blueprint.phases.map((phase, idx) => {
          const isOpen = Boolean(expandedKeys[phase.phaseKey]);
          const tone =
            TONE_CLASSES[phase.color as AccentTone] ?? TONE_CLASSES.cobalt;
          const prog = progress.phaseProgress[phase.id] ?? {
            done: 0,
            total: phase.modules.length,
            pct: 0,
            isComplete: false,
          };

          return (
            <article
              key={phase.id}
              id={`phase-card-${phase.phaseKey}`}
              className={cn(
                "atlas-card scroll-mt-20 overflow-hidden transition-all",
                focusedPhaseKey === phase.phaseKey &&
                  "ring-2 ring-[#104bff]/25",
                prog.isComplete && "border-[#1f9e68]/40"
              )}
            >
              {/* Phase Header */}
              <button
                type="button"
                onClick={() =>
                  setExpandedKeys((prev) => ({
                    ...prev,
                    [phase.phaseKey]: !prev[phase.phaseKey],
                  }))
                }
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-[#fafafa]"
              >
                <div className="flex items-start gap-3.5">
                  <span
                    className={cn(
                      "mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border font-mono text-[12px] font-semibold",
                      prog.isComplete
                        ? "border-[#1f9e68]/30 bg-[#1f9e68]/10 text-[#16794a]"
                        : tone.badge
                    )}
                  >
                    {prog.isComplete ? (
                      <Check className="h-4 w-4" strokeWidth={2.2} />
                    ) : (
                      `0${idx + 1}`
                    )}
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#71717a]">
                        {phase.stageTag}
                      </span>
                      <span className="rounded-md bg-[#f4f4f6] px-2 py-0.5 font-mono text-[10px] text-[#52525b]">
                        {phase.duration}
                      </span>
                    </div>
                    <h3 className="mt-0.5 text-[16px] font-semibold tracking-[-0.02em] text-[#18181b]">
                      {phase.title}
                    </h3>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-4">
                  <div className="hidden items-center gap-2.5 sm:flex">
                    <span className="font-mono text-[11px] font-medium text-[#52525b]">
                      {prog.done}/{prog.total} topics
                    </span>
                    <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#eceef2]">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${prog.pct}%`,
                          backgroundColor: prog.isComplete
                            ? "#1f9e68"
                            : tone.hex,
                        }}
                      />
                    </div>
                  </div>
                  {isOpen ? (
                    <ChevronUp
                      className="h-4 w-4 text-[#71717a]"
                      strokeWidth={1.8}
                    />
                  ) : (
                    <ChevronDown
                      className="h-4 w-4 text-[#71717a]"
                      strokeWidth={1.8}
                    />
                  )}
                </div>
              </button>

              {/* Expanded Phase Body */}
              {isOpen && (
                <div className="space-y-5 border-t border-[#f0f0f3] px-5 py-5">
                  {/* Prerequisite & Why Not Skip */}
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div className="rounded-[11px] border border-[#e6e7ec] bg-[#f8f9fa] p-3.5">
                      <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#104bff]">
                        <LockOpen className="h-3.5 w-3.5" strokeWidth={1.8} />
                        What Unlocks This Phase
                      </div>
                      <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#3f3f46]">
                        {phase.prerequisiteFrom}
                      </p>
                    </div>
                    <div className="rounded-[11px] border border-[#f2e2c8] bg-[#fffaf2] p-3.5">
                      <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#b45309]">
                        <AlertTriangle
                          className="h-3.5 w-3.5"
                          strokeWidth={1.8}
                        />
                        Why You Must Not Skip It
                      </div>
                      <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#52525b]">
                        {phase.whyNotSkip}
                      </p>
                    </div>
                  </div>

                  {/* Phase Paired Triad */}
                  <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
                    <a
                      href={phase.pairedResources.course.url}
                      target="_blank"
                      rel="noreferrer"
                      className="group flex items-start justify-between gap-2 rounded-[11px] border border-[#e6e7ec] bg-white p-3 transition hover:border-[#104bff]/40"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#104bff]">
                          <GraduationCap className="h-3.5 w-3.5" strokeWidth={1.7} />
                          Phase Course
                        </div>
                        <div className="mt-1 truncate text-[12.5px] font-semibold text-[#18181b] group-hover:text-[#104bff]">
                          {phase.pairedResources.course.title}
                        </div>
                        <div className="text-[11px] text-[#71717a]">
                          {phase.pairedResources.course.platform || "Structured Course"}
                        </div>
                      </div>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#a1a1aa] group-hover:text-[#104bff]" />
                    </a>

                    <a
                      href={phase.pairedResources.book.url}
                      target="_blank"
                      rel="noreferrer"
                      className="group flex items-start justify-between gap-2 rounded-[11px] border border-[#e6e7ec] bg-white p-3 transition hover:border-[#6a4cf5]/40"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#6a4cf5]">
                          <BookMarked className="h-3.5 w-3.5" strokeWidth={1.7} />
                          Canonical Book
                        </div>
                        <div className="mt-1 truncate text-[12.5px] font-semibold text-[#18181b] group-hover:text-[#6a4cf5]">
                          {phase.pairedResources.book.title}
                        </div>
                        <div className="text-[11px] text-[#71717a]">
                          {phase.pairedResources.book.author || "Foundational Reference"}
                        </div>
                      </div>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#a1a1aa] group-hover:text-[#6a4cf5]" />
                    </a>

                    <a
                      href={phase.pairedResources.visual.url}
                      target="_blank"
                      rel="noreferrer"
                      className="group flex items-start justify-between gap-2 rounded-[11px] border border-[#e6e7ec] bg-white p-3 transition hover:border-[#0d9488]/40"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#0f766e]">
                          <Eye className="h-3.5 w-3.5" strokeWidth={1.7} />
                          Visual Companion
                        </div>
                        <div className="mt-1 truncate text-[12.5px] font-semibold text-[#18181b] group-hover:text-[#0f766e]">
                          {phase.pairedResources.visual.title}
                        </div>
                        <div className="text-[11px] text-[#71717a]">
                          {phase.pairedResources.visual.platform || "Interactive Sandbox"}
                        </div>
                      </div>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#a1a1aa] group-hover:text-[#0f766e]" />
                    </a>
                  </div>

                  {/* Topic-by-Topic Syllabus Checklist */}
                  <div>
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#5f5f68]">
                        {phase.syllabusLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => onAskAiAboutPhase(idx + 1, phase.title)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#6a4cf5]/[0.08] px-2.5 py-1 text-[11.5px] font-medium text-[#6a4cf5] transition hover:bg-[#6a4cf5] hover:text-white"
                      >
                        <MessageSquareText
                          className="h-3.5 w-3.5"
                          strokeWidth={1.7}
                        />
                        Ask AI Tutor about Phase 0{idx + 1}
                      </button>
                    </div>

                    <div className="divide-y divide-[#f0f0f3] rounded-[12px] border border-[#e6e7ec] bg-white">
                      {phase.modules.map((mod) => (
                        <label
                          key={mod.id}
                          className={cn(
                            "flex cursor-pointer items-start gap-3.5 px-4 py-3 transition hover:bg-[#fafbff]",
                            mod.completed && "bg-[#f8fcf9]"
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
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded bg-[#f1f2f5] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#52525b]">
                                {mod.code}
                              </span>
                              <span
                                className={cn(
                                  "text-[13.5px] font-semibold text-[#18181b]",
                                  mod.completed &&
                                    "text-[#5f5f68] line-through"
                                )}
                              >
                                {mod.title}
                              </span>
                            </div>
                            <p className="mt-1 text-[12.5px] leading-relaxed text-[#5f5f68]">
                              {mod.concepts}
                            </p>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
