"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MarkerType,
  type Node,
  type Edge,
} from "@xyflow/react";
import dagre from "dagre";
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Award,
  BookMarked,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Eye,
  GraduationCap,
  Layers,
  Network,
} from "lucide-react";
import {
  getMasterArchitectureForSkill,
  type ArchitectureLayerItem,
} from "@/lib/domain-taxonomy";
import {
  computeBlueprintProgress,
  getCoursesCoveringConcept,
  rankCoursesForPurpose,
} from "@/lib/recommendation-engine";
import {
  TONE_CLASSES,
  type AccentTone,
  type SkillBlueprintDTO,
  type SkillPhaseDTO,
} from "@/lib/types";
import { cn } from "@/lib/utils";

const ISOMETRIC_PALETTE: Record<
  AccentTone,
  {
    top: string;
    left: string;
    right: string;
    tierBorder: string;
    tierBg: string;
    tierLabel: string;
    accentHex: string;
  }
> = {
  violet: {
    top: "#9333ea",
    left: "#7e22ce",
    right: "#6b21a8",
    tierBorder: "border-[#a855f7]/35",
    tierBg: "bg-[#faf5ff]/55",
    tierLabel: "text-[#7e22ce]",
    accentHex: "#7e22ce",
  },
  cobalt: {
    top: "#2563eb",
    left: "#1d4ed8",
    right: "#1e40af",
    tierBorder: "border-[#2563eb]/35",
    tierBg: "bg-[#eff6ff]/55",
    tierLabel: "text-[#1d4ed8]",
    accentHex: "#2563eb",
  },
  teal: {
    top: "#0d9488",
    left: "#0f766e",
    right: "#115e59",
    tierBorder: "border-[#0d9488]/35",
    tierBg: "bg-[#f0fdfa]/55",
    tierLabel: "text-[#0f766e]",
    accentHex: "#0d9488",
  },
  amber: {
    top: "#d97706",
    left: "#b45309",
    right: "#92400e",
    tierBorder: "border-[#d97706]/35",
    tierBg: "bg-[#fffbeb]/60",
    tierLabel: "text-[#b45309]",
    accentHex: "#d97706",
  },
  slate: {
    top: "#64748b",
    left: "#475569",
    right: "#334155",
    tierBorder: "border-[#94a3b8]/45",
    tierBg: "bg-[#f8fafc]",
    tierLabel: "text-[#475569]",
    accentHex: "#475569",
  },
  emerald: {
    top: "#10b981",
    left: "#059669",
    right: "#047857",
    tierBorder: "border-[#10b981]/35",
    tierBg: "bg-[#ecfdf5]/55",
    tierLabel: "text-[#047857]",
    accentHex: "#059669",
  },
  rose: {
    top: "#e11d48",
    left: "#be123c",
    right: "#9f1239",
    tierBorder: "border-[#e11d48]/35",
    tierBg: "bg-[#fff1f2]/55",
    tierLabel: "text-[#be123c]",
    accentHex: "#e11d48",
  },
};

function IsometricLayerSlab({
  num,
  color,
}: {
  num: number;
  color: AccentTone;
}) {
  const pal = ISOMETRIC_PALETTE[color] ?? ISOMETRIC_PALETTE.cobalt;
  return (
    <svg
      width="44"
      height="34"
      viewBox="0 0 48 38"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0 drop-shadow-[0_2px_4px_rgba(15,23,42,0.12)]"
      aria-hidden="true"
    >
      <polygon points="24,2 45,12.5 24,23 3,12.5" fill={pal.top} />
      <polygon points="3,12.5 24,23 24,35 3,24.5" fill={pal.left} />
      <polygon points="45,12.5 24,23 24,35 45,24.5" fill={pal.right} />
      <polyline
        points="4,12.5 24,2.5 44,12.5"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="1"
        fill="none"
      />
      <text
        x="24"
        y="15.5"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="11"
        fontWeight="700"
        fontFamily="var(--font-geist-mono), monospace"
      >
        {num}
      </text>
    </svg>
  );
}

function getPlatformPillClass(platform: string) {
  const lower = platform.toLowerCase();
  if (lower.includes("youtube"))
    return "bg-[#fbebe8] text-[#c2372b] border-[#f4cfc8]";
  if (lower.includes("coursera"))
    return "bg-[#104bff]/[0.08] text-[#104bff] border-[#104bff]/20";
  if (lower.includes("udemy"))
    return "bg-[#6a4cf5]/[0.09] text-[#6a4cf5] border-[#6a4cf5]/20";
  if (lower.includes("university") || lower.includes("ocw"))
    return "bg-[#18181b]/[0.07] text-[#18181b] border-[#d4d4d8]";
  return "bg-[#0d9488]/[0.09] text-[#0f766e] border-[#0d9488]/20";
}

function buildDagreGraph(
  blueprint: SkillBlueprintDTO,
  phaseProgress: Record<
    string,
    { done: number; total: number; pct: number; isComplete: boolean }
  >
) {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: "LR", nodesep: 38, ranksep: 64 });

  const nodes: Node[] = [];
  const edges: Edge[] = [];

  blueprint.phases.forEach((phase, idx) => {
    const tone = TONE_CLASSES[phase.color] ?? TONE_CLASSES.cobalt;
    const prog = phaseProgress[phase.id] ?? {
      done: 0,
      total: phase.modules.length,
      pct: 0,
      isComplete: false,
    };

    const nodeId = phase.phaseKey;
    g.setNode(nodeId, { width: 228, height: 108 });

    nodes.push({
      id: nodeId,
      position: { x: 0, y: 0 },
      data: {
        label: (
          <div className="flex flex-col gap-1.5 text-left">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#71717a]">
                PHASE 0{idx + 1} · {phase.duration}
              </span>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 font-mono text-[9px] font-medium",
                  prog.isComplete
                    ? "bg-[#1f9e68]/15 text-[#16794a]"
                    : "bg-[#f1f2f5] text-[#52525b]"
                )}
              >
                {prog.done}/{prog.total}
              </span>
            </div>
            <div className="line-clamp-2 text-[12px] font-semibold leading-snug text-[#18181b]">
              {phase.title}
            </div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-[#eceef2]">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${prog.pct}%`,
                  backgroundColor: prog.isComplete ? "#1f9e68" : tone.hex,
                }}
              />
            </div>
          </div>
        ),
      },
      style: {
        width: 228,
        background: "#ffffff",
        border: `1.5px solid ${prog.isComplete ? "#1f9e68" : "#e4e4e7"}`,
        borderTop: `3px solid ${prog.isComplete ? "#1f9e68" : tone.hex}`,
        borderRadius: 12,
        padding: "10px 12px",
        boxShadow: "0 2px 10px rgba(15, 23, 42, 0.04)",
      },
    });

    if (idx > 0) {
      const prevId = blueprint.phases[idx - 1].phaseKey;
      g.setEdge(prevId, nodeId);
      edges.push({
        id: `e-${prevId}-${nodeId}`,
        source: prevId,
        target: nodeId,
        type: "smoothstep",
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: "#a1a1aa",
          width: 14,
          height: 14,
        },
        style: { stroke: "#c4c4cc", strokeWidth: 1.5 },
      });
    }
  });

  dagre.layout(g);

  return {
    nodes: nodes.map((node) => {
      const pos = g.node(node.id);
      return { ...node, position: { x: pos.x - 114, y: pos.y - 54 } };
    }),
    edges,
  };
}

function getLayerPhases(
  blueprint: SkillBlueprintDTO,
  layer: ArchitectureLayerItem
): Array<{ phase: SkillPhaseDTO; orderNum: number }> {
  const keys =
    layer.phaseKeys && layer.phaseKeys.length > 0
      ? layer.phaseKeys
      : [layer.phaseKey];

  const found: Array<{ phase: SkillPhaseDTO; orderNum: number }> = [];
  keys.forEach((k) => {
    const idx = blueprint.phases.findIndex((p) => p.phaseKey === k);
    if (idx !== -1 && !found.some((f) => f.phase.id === blueprint.phases[idx].id)) {
      found.push({ phase: blueprint.phases[idx], orderNum: idx + 1 });
    }
  });

  if (found.length === 0 && blueprint.phases[0]) {
    found.push({ phase: blueprint.phases[0], orderNum: 1 });
  }
  return found;
}

export function MasterArchitectureCard({
  blueprint,
  focusedLayerNum = null,
  onJumpToPhase,
}: {
  blueprint: SkillBlueprintDTO;
  focusedLayerNum?: number | null;
  onJumpToPhase: (phaseKey: string) => void;
}) {
  const arch = useMemo(
    () => getMasterArchitectureForSkill(blueprint),
    [blueprint]
  );

  const [viewMode, setViewMode] = useState<"stack" | "graph">("stack");
  const [expandedLayerNum, setExpandedLayerNum] = useState<number | null>(
    focusedLayerNum
  );

  useEffect(() => {
    if (focusedLayerNum != null) {
      setViewMode("stack");
      setExpandedLayerNum(focusedLayerNum);
      setTimeout(() => {
        const el = document.getElementById(`arch-layer-${focusedLayerNum}`);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 80);
    }
  }, [focusedLayerNum]);

  const progress = useMemo(
    () => computeBlueprintProgress(blueprint),
    [blueprint]
  );

  const rankedCourses = useMemo(
    () =>
      rankCoursesForPurpose(
        blueprint.courses,
        blueprint.selectedPurpose,
        blueprint.heatmapTopics
      ),
    [blueprint.courses, blueprint.selectedPurpose, blueprint.heatmapTopics]
  );

  const graphData = useMemo(
    () => buildDagreGraph(blueprint, progress.phaseProgress),
    [blueprint, progress.phaseProgress]
  );

  const totalLayers = arch.tiers.reduce((acc, t) => acc + t.layers.length, 0);

  return (
    <section className="atlas-card overflow-hidden">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 border-b border-[#eceef2] px-5 py-4 sm:flex-row sm:items-center">
        <div>
          <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#104bff]">
            {arch.eyebrow}
          </div>
          <h2 className="mt-1 text-[17px] font-semibold tracking-[-0.025em] text-[#18181b]">
            {arch.title}
          </h2>
          <p className="mt-0.5 text-[12.5px] text-[#5f5f68]">
            Every layer shows its respective phases inside the tier card. Click
            any layer to inspect its phases, topics, and visual course
            comparison inline.
          </p>
        </div>

        <div className="segmented-track inline-flex shrink-0 items-center self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode("stack")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-[12px] font-medium transition",
              viewMode === "stack"
                ? "bg-white font-semibold text-[#18181b] shadow-[0_1px_3px_rgba(15,23,42,0.08)]"
                : "text-[#5f5f68] hover:text-[#18181b]"
            )}
          >
            <Layers className="h-3.5 w-3.5" strokeWidth={1.7} />
            Bottom-Up Stack ({totalLayers})
          </button>
          <button
            type="button"
            onClick={() => setViewMode("graph")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-[12px] font-medium transition",
              viewMode === "graph"
                ? "bg-white font-semibold text-[#18181b] shadow-[0_1px_3px_rgba(15,23,42,0.08)]"
                : "text-[#5f5f68] hover:text-[#18181b]"
            )}
          >
            <Network className="h-3.5 w-3.5" strokeWidth={1.7} />
            Phase Graph
          </button>
        </div>
      </div>

      {viewMode === "stack" ? (
        <div className="p-5">
          <div className="space-y-1">
            {arch.tiers.map((tier, tIdx) => {
              const pal =
                ISOMETRIC_PALETTE[tier.color] ?? ISOMETRIC_PALETTE.cobalt;

              return (
                <div key={tier.id}>
                  {/* Tier Container */}
                  <div
                    className={cn(
                      "rounded-[14px] border p-4 transition-colors",
                      pal.tierBorder,
                      pal.tierBg
                    )}
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={cn(
                          "font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em]",
                          pal.tierLabel
                        )}
                      >
                        {tier.roman} — {tier.label}
                      </span>
                      <span className="font-mono text-[10px] text-[#71717a]">
                        {tier.layers.length} layers · click any layer to expand
                        phases &amp; courses
                      </span>
                    </div>

                    <div className="space-y-2">
                      {tier.layers.map((layer) => {
                        const isExpanded = expandedLayerNum === layer.num;
                        const layerPhases = getLayerPhases(blueprint, layer);

                        // Resolve matching courses covering this layer (with coverage level + full rubric scores)
                        const layerCourseTags = getCoursesCoveringConcept(
                          blueprint,
                          `${layer.title} ${layer.subtopics.join(" ")} ${layer.detail}`,
                          layer.phaseKey
                        );
                        const layerCourses = layerCourseTags
                          .map((tag) => {
                            const ranked = rankedCourses.find(
                              (r) => r.course.courseKey === tag.courseKey
                            );
                            return ranked
                              ? { ...ranked, coverageLevel: tag.level }
                              : null;
                          })
                          .filter(
                            (
                              x
                            ): x is NonNullable<typeof x> => x !== null
                          );

                        return (
                          <div
                            key={layer.num}
                            id={`arch-layer-${layer.num}`}
                            className={cn(
                              "scroll-mt-24 overflow-hidden rounded-[12px] border transition-all",
                              isExpanded
                                ? "border-[#104bff]/45 bg-white shadow-[0_6px_22px_rgba(16,75,255,0.08)]"
                                : "border-white/90 bg-white/85 hover:border-[#d4d4d8] hover:bg-white"
                            )}
                          >
                            {/* Clickable Layer Header Row showing ALL Respective Phases Inline */}
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedLayerNum((prev) =>
                                  prev === layer.num ? null : layer.num
                                )
                              }
                              aria-expanded={isExpanded}
                              className="group flex w-full flex-col justify-between gap-3 px-3.5 py-3 text-left lg:flex-row lg:items-center"
                            >
                              <div className="flex min-w-0 items-center gap-3.5">
                                <IsometricLayerSlab
                                  num={layer.num}
                                  color={tier.color}
                                />
                                <div className="min-w-0">
                                  <div className="text-[14px] font-semibold leading-snug tracking-[-0.015em] text-[#18181b] group-hover:text-[#104bff]">
                                    {layer.title}
                                  </div>
                                  <div className="mt-0.5 text-[12px] text-[#64748b]">
                                    {layer.subtopics.join(" · ")}
                                  </div>
                                </div>
                              </div>

                              {/* Inline Respective Phase Pills + Expand Indicator */}
                              <div className="flex flex-wrap items-center gap-1.5 pl-[58px] lg:justify-end lg:pl-0">
                                {layerPhases.map(({ phase, orderNum }) => {
                                  const prog = progress.phaseProgress[phase.id];
                                  const pTone =
                                    TONE_CLASSES[phase.color] ??
                                    TONE_CLASSES.cobalt;
                                  return (
                                    <span
                                      key={phase.id}
                                      className={cn(
                                        "inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 font-mono text-[10px] font-medium transition",
                                        isExpanded
                                          ? "border-[#104bff]/25 bg-[#104bff]/[0.06] text-[#104bff]"
                                          : "border-[#e6e7ec] bg-[#f8f9fa] text-[#3f3f46]"
                                      )}
                                    >
                                      <span
                                        className={cn(
                                          "h-1.5 w-1.5 rounded-full",
                                          prog?.isComplete
                                            ? "bg-[#1f9e68]"
                                            : pTone.dot
                                        )}
                                      />
                                      <span>Phase 0{orderNum}</span>
                                      <span className="hidden max-w-[130px] truncate font-sans text-[10.5px] font-normal text-[#6b6b76] xl:inline">
                                        {phase.title}
                                      </span>
                                    </span>
                                  );
                                })}

                                <span
                                  className={cn(
                                    "ml-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition",
                                    isExpanded
                                      ? "border-[#104bff]/30 bg-[#104bff] text-white"
                                      : "border-[#e4e4e7] bg-white text-[#71717a] group-hover:border-[#104bff]/40 group-hover:text-[#104bff]"
                                  )}
                                >
                                  {isExpanded ? (
                                    <ChevronDown
                                      className="h-3.5 w-3.5"
                                      strokeWidth={2}
                                    />
                                  ) : (
                                    <ChevronRight
                                      className="h-3.5 w-3.5"
                                      strokeWidth={2}
                                    />
                                  )}
                                </span>
                              </div>
                            </button>

                            {/* =============================================== */}
                            {/* INLINE EXPANDED PANEL: ALL PHASES + COURSES     */}
                            {/* =============================================== */}
                            {isExpanded && (
                              <div className="space-y-4 border-t border-[#eceef2] bg-[#fafbfc] p-4">
                                {/* Layer Summary Strip */}
                                <div className="flex flex-col justify-between gap-2 rounded-[10px] border border-[#e6e7ec] bg-white px-3.5 py-2.5 sm:flex-row sm:items-center">
                                  <p className="text-[12.5px] leading-relaxed text-[#3f3f46]">
                                    <strong className="font-semibold text-[#18181b]">
                                      Layer {String(layer.num).padStart(2, "0")}{" "}
                                      Scope:
                                    </strong>{" "}
                                    {layer.detail}
                                  </p>
                                  <span className="shrink-0 font-mono text-[10.5px] font-medium text-[#104bff]">
                                    {layerPhases.length} phase
                                    {layerPhases.length > 1 ? "s" : ""} ·{" "}
                                    {layerCourses.length} matching courses
                                  </span>
                                </div>

                                {/* 1. RESPECTIVE PHASES FOR THIS LAYER */}
                                <div className="space-y-2">
                                  <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5f5f68]">
                                    RESPECTIVE PHASES IN LAYER{" "}
                                    {String(layer.num).padStart(2, "0")}
                                  </div>

                                  <div
                                    className={cn(
                                      "grid grid-cols-1 gap-3",
                                      layerPhases.length > 1 && "lg:grid-cols-2"
                                    )}
                                  >
                                    {layerPhases.map(({ phase, orderNum }) => {
                                      const prog = progress.phaseProgress[
                                        phase.id
                                      ] ?? {
                                        done: 0,
                                        total: phase.modules.length,
                                        pct: 0,
                                        isComplete: false,
                                      };
                                      const pTone =
                                        TONE_CLASSES[phase.color] ??
                                        TONE_CLASSES.cobalt;

                                      return (
                                        <div
                                          key={phase.id}
                                          className="flex flex-col justify-between rounded-[12px] border border-[#e6e7ec] bg-white p-3.5"
                                        >
                                          <div>
                                            <div className="flex items-start justify-between gap-2">
                                              <div className="flex items-center gap-2">
                                                <span
                                                  className={cn(
                                                    "inline-flex rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold",
                                                    pTone.badge
                                                  )}
                                                >
                                                  PHASE 0{orderNum}
                                                </span>
                                                <span className="font-mono text-[10.5px] text-[#71717a]">
                                                  {phase.duration}
                                                </span>
                                              </div>
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  onJumpToPhase(phase.phaseKey)
                                                }
                                                className="inline-flex items-center gap-1 rounded-md bg-[#18181b] px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-[#104bff]"
                                              >
                                                Full Checklist
                                                <ArrowRight className="h-3 w-3" />
                                              </button>
                                            </div>

                                            <h4 className="mt-2 text-[14.5px] font-semibold tracking-[-0.015em] text-[#18181b]">
                                              {phase.title}
                                            </h4>

                                            {/* Visual Mastery Progress Bar */}
                                            <div className="mt-2 flex items-center gap-2.5">
                                              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#eceef2]">
                                                <div
                                                  className="h-full rounded-full transition-all"
                                                  style={{
                                                    width: `${Math.max(4, prog.pct)}%`,
                                                    backgroundColor:
                                                      prog.isComplete
                                                        ? "#1f9e68"
                                                        : pal.accentHex,
                                                  }}
                                                />
                                              </div>
                                              <span className="shrink-0 font-mono text-[10px] font-medium text-[#52525b]">
                                                {prog.done}/{prog.total} topics
                                              </span>
                                            </div>

                                            {/* Topics & Subjects Pills */}
                                            <div className="mt-3 flex flex-wrap gap-1.5">
                                              {phase.modules.map((m) => (
                                                <span
                                                  key={m.id}
                                                  className={cn(
                                                    "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px]",
                                                    m.completed
                                                      ? "border-[#1f9e68]/25 bg-[#1f9e68]/10 text-[#16794a]"
                                                      : "border-[#eceef2] bg-[#f8f9fa] text-[#3f3f46]"
                                                  )}
                                                >
                                                  {m.completed && (
                                                    <CheckCircle2 className="h-3 w-3 shrink-0" />
                                                  )}
                                                  <span className="font-mono text-[9.5px] text-[#71717a]">
                                                    {m.code}
                                                  </span>
                                                  <span className="font-medium">
                                                    {m.title}
                                                  </span>
                                                </span>
                                              ))}
                                            </div>
                                          </div>

                                          {/* Paired Phase Triad Mini-Strip */}
                                          <div className="mt-3 grid grid-cols-1 gap-1.5 border-t border-[#f0f0f3] pt-2.5 sm:grid-cols-3">
                                            <a
                                              href={
                                                phase.pairedResources.course.url
                                              }
                                              target="_blank"
                                              rel="noreferrer"
                                              className="group flex items-center gap-1.5 rounded-lg bg-[#f8faff] px-2 py-1.5 text-[11px] transition hover:bg-[#eff5ff]"
                                            >
                                              <GraduationCap className="h-3.5 w-3.5 shrink-0 text-[#104bff]" />
                                              <span className="truncate font-medium text-[#18181b] group-hover:text-[#104bff]">
                                                {
                                                  phase.pairedResources.course
                                                    .title
                                                }
                                              </span>
                                            </a>
                                            <a
                                              href={
                                                phase.pairedResources.book.url
                                              }
                                              target="_blank"
                                              rel="noreferrer"
                                              className="group flex items-center gap-1.5 rounded-lg bg-[#faf8ff] px-2 py-1.5 text-[11px] transition hover:bg-[#f3efff]"
                                            >
                                              <BookMarked className="h-3.5 w-3.5 shrink-0 text-[#6a4cf5]" />
                                              <span className="truncate font-medium text-[#18181b] group-hover:text-[#6a4cf5]">
                                                {
                                                  phase.pairedResources.book
                                                    .title
                                                }
                                              </span>
                                            </a>
                                            <a
                                              href={
                                                phase.pairedResources.visual.url
                                              }
                                              target="_blank"
                                              rel="noreferrer"
                                              className="group flex items-center gap-1.5 rounded-lg bg-[#f0fdfa] px-2 py-1.5 text-[11px] transition hover:bg-[#e6faf6]"
                                            >
                                              <Eye className="h-3.5 w-3.5 shrink-0 text-[#0f766e]" />
                                              <span className="truncate font-medium text-[#18181b] group-hover:text-[#0f766e]">
                                                {
                                                  phase.pairedResources.visual
                                                    .title
                                                }
                                              </span>
                                            </a>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>

                                {/* 2. VISUAL COURSES COVERING THIS LAYER */}
                                {layerCourses.length > 0 && (
                                  <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                      <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5f5f68]">
                                        COURSES COVERING THIS LAYER (VISUAL
                                        COMPARISON)
                                      </span>
                                      <span className="font-mono text-[10px] text-[#71717a]">
                                        Coverage · Depth · Hands-On · Visual
                                      </span>
                                    </div>

                                    <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
                                      {layerCourses.map((item, cIdx) => {
                                        const covBadge =
                                          item.coverageLevel === "deep"
                                            ? "bg-[#104bff]/10 text-[#104bff] border-[#104bff]/25"
                                            : item.coverageLevel === "core"
                                              ? "bg-[#1f9e68]/10 text-[#16794a] border-[#1f9e68]/25"
                                              : "bg-[#d97706]/10 text-[#b45309] border-[#d97706]/25";

                                        return (
                                          <div
                                            key={item.course.id}
                                            className={cn(
                                              "flex flex-col justify-between rounded-[11px] border bg-white p-3.5 transition",
                                              cIdx === 0
                                                ? "border-[#104bff]/35 shadow-[0_2px_10px_rgba(16,75,255,0.06)]"
                                                : "border-[#e6e7ec]"
                                            )}
                                          >
                                            <div>
                                              <div className="flex items-center justify-between gap-1.5">
                                                <span
                                                  className={cn(
                                                    "rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-medium",
                                                    getPlatformPillClass(
                                                      item.course.platform
                                                    )
                                                  )}
                                                >
                                                  {item.course.platformBadge}
                                                </span>
                                                <span
                                                  className={cn(
                                                    "rounded-md border px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase",
                                                    covBadge
                                                  )}
                                                >
                                                  {item.coverageLevel}
                                                </span>
                                              </div>

                                              <div className="mt-2 flex items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                  <div className="flex items-center gap-1 text-[13px] font-semibold leading-snug text-[#18181b]">
                                                    {cIdx === 0 && (
                                                      <Award className="h-3.5 w-3.5 shrink-0 text-[#104bff]" />
                                                    )}
                                                    <span className="truncate">
                                                      {item.course.shortTitle}
                                                    </span>
                                                  </div>
                                                  <div className="mt-0.5 font-mono text-[10px] text-[#71717a]">
                                                    {item.course.cost} ·{" "}
                                                    {item.course.duration}
                                                  </div>
                                                </div>
                                                <span className="shrink-0 font-mono text-[12px] font-bold text-[#104bff]">
                                                  {item.compositeScore}
                                                </span>
                                              </div>

                                              {/* Clean 4-Metric Visual Micro-Bars */}
                                              <div className="mt-3 space-y-1.5">
                                                {[
                                                  {
                                                    label: "Coverage",
                                                    val: item.course.metrics
                                                      .coverage,
                                                    color: "#104bff",
                                                  },
                                                  {
                                                    label: "Depth",
                                                    val: item.course.metrics
                                                      .depth,
                                                    color: "#6a4cf5",
                                                  },
                                                  {
                                                    label: "Hands-On",
                                                    val: item.course.metrics
                                                      .handsOn,
                                                    color: "#1f9e68",
                                                  },
                                                  {
                                                    label: "Visual",
                                                    val: item.course.metrics
                                                      .visual,
                                                    color: "#d97706",
                                                  },
                                                ].map((bar) => (
                                                  <div
                                                    key={bar.label}
                                                    className="flex items-center gap-2"
                                                  >
                                                    <span className="w-[52px] font-mono text-[9.5px] text-[#71717a]">
                                                      {bar.label}
                                                    </span>
                                                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#f1f2f5]">
                                                      <div
                                                        className="h-full rounded-full"
                                                        style={{
                                                          width: `${bar.val}%`,
                                                          backgroundColor:
                                                            bar.color,
                                                        }}
                                                      />
                                                    </div>
                                                    <span className="w-5 text-right font-mono text-[9.5px] font-medium text-[#18181b]">
                                                      {bar.val}
                                                    </span>
                                                  </div>
                                                ))}
                                              </div>
                                            </div>

                                            <div className="mt-3 flex items-center justify-between border-t border-[#f2f2f5] pt-2.5">
                                              <span className="truncate text-[11px] text-[#5f5f68]">
                                                {item.course.bestFor}
                                              </span>
                                              <a
                                                href={item.course.url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex shrink-0 items-center gap-1 text-[11.5px] font-semibold text-[#104bff] hover:underline"
                                              >
                                                Open
                                                <ArrowUpRight className="h-3 w-3" />
                                              </a>
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Upward dependency connector arrow between tiers */}
                  {tIdx < arch.tiers.length - 1 && (
                    <div className="flex items-center justify-center py-1.5">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#e4e4e7] bg-white text-[#71717a] shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                        <ArrowUp className="h-3.5 w-3.5" strokeWidth={1.8} />
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="h-[340px] w-full bg-white">
          <ReactFlow
            nodes={graphData.nodes}
            edges={graphData.edges}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            onNodeClick={(_evt, node) => onJumpToPhase(node.id)}
            proOptions={{ hideAttribution: true }}
          >
            <Background gap={22} size={1} color="#e4e4e7" />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>
      )}
    </section>
  );
}
