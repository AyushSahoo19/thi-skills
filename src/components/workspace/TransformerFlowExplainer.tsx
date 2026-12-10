"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BookMarked,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  GraduationCap,
  HelpCircle,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import {
  buildExplainerGraph,
  traceConnectedSubgraph,
  type ExplainerEdge,
} from "@/lib/explainer-graph";
import type {
  CoverageLevel,
  LearningPurposeId,
  ResourceCategory,
  SkillBlueprintDTO,
} from "@/lib/types";
import { cn } from "@/lib/utils";

interface RibbonPath {
  id: string;
  d: string;
  gradientId: string;
  stage: ExplainerEdge["stage"];
  strength: number;
}

const GUIDE_STEPS = [
  {
    step: 1,
    title: "Layers → Phases (Bottom-Up Foundation)",
    body: "Column 1 groups the skill into 5 engineering tiers (Slate). Curved SVG ribbons flow each architectural layer directly into the sequenced Learning Phases (Sky Blue) that build it.",
  },
  {
    step: 2,
    title: "Phases → Topics & Subjects",
    body: "Each Phase fans out into its core syllabus Topics. Coral markers highlight early foundational prerequisites; Mint markers represent applied and production subjects.",
  },
  {
    step: 3,
    title: "Interactive Topic × Course Dot Matrix",
    body: "The center stacked paper deck mirrors Transformer Explainer's Attention head: every circle encodes how deeply a Course covers a Topic (Deep violet, Core emerald, Brief amber, or empty).",
  },
  {
    step: 4,
    title: "Live Probability Bars & Best Picks",
    body: "Column 5 ranks every cross-platform course with Softmax-normalized match bars. Vivid violet (#7E3AF2) marks the #1 Best Pick. Drag the Theory ↔ Hands-On slider to watch rankings respond live.",
  },
  {
    step: 5,
    title: "Category-Wise Linkage (Career · Technical · Mastery)",
    body: "Below the ranked courses, 5 Category nodes connect every course to Career, Technical Builder, First-Principles Mastery, Mental Map, and 30-Day Rapid goals.",
  },
  {
    step: 6,
    title: "Books & Segregated Resources",
    body: "Hover or click ANY node across all 6 columns to illuminate its complete upstream and downstream learning signal all the way to canonical Books, Visualizers, Articles, and Projects.",
  },
];

function dotFillForLevel(level: CoverageLevel): string {
  switch (level) {
    case "deep":
      return "#6C2BD9";
    case "core":
      return "#10B981";
    case "brief":
      return "#F59E0B";
    default:
      return "#E5E7EB";
  }
}

function gradientForStage(stage: ExplainerEdge["stage"]): string {
  switch (stage) {
    case "layer-phase":
      return "url(#grad-slate-blue)";
    case "phase-topic":
      return "url(#grad-blue-mint)";
    case "topic-course":
      return "url(#grad-mint-purple)";
    case "course-category":
      return "url(#grad-purple-indigo)";
    case "category-resource":
    default:
      return "url(#grad-indigo-amber)";
  }
}

export function TransformerFlowExplainer({
  blueprint,
  onJumpToLayer,
  onJumpToPhase,
  onJumpToCourse,
  onJumpToCategory,
  onJumpToResource,
}: {
  blueprint: SkillBlueprintDTO;
  onJumpToLayer: (layerNum: number) => void;
  onJumpToPhase: (phaseKey: string) => void;
  onJumpToCourse: (courseKey: string) => void;
  onJumpToCategory: (purposeId: LearningPurposeId) => void;
  onJumpToResource: (resourceId: string, category: ResourceCategory) => void;
}) {
  const [activeCategory, setActiveCategory] = useState<
    LearningPurposeId | "all"
  >("all");
  const [handsOnBias, setHandsOnBias] = useState<number>(50);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [lockedNodeId, setLockedNodeId] = useState<string | null>(null);
  const [hoveredCell, setHoveredCell] = useState<{
    topicId: string;
    courseId: string;
    topicLabel: string;
    courseTitle: string;
    level: CoverageLevel;
  } | null>(null);
  const [deckMode, setDeckMode] = useState<"matrix" | "scores">("matrix");
  const [showFormula, setShowFormula] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideStepIdx, setGuideStepIdx] = useState(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<Record<string, HTMLElement | null>>({});
  const [svgSize, setSvgSize] = useState({ width: 1260, height: 640 });
  const [ribbons, setRibbons] = useState<RibbonPath[]>([]);

  const graph = useMemo(
    () =>
      buildExplainerGraph(blueprint, {
        activeCategory,
        handsOnBias,
      }),
    [blueprint, activeCategory, handsOnBias]
  );

  // Reset locked selection when switching skills
  useEffect(() => {
    setLockedNodeId(null);
    setHoveredNodeId(null);
  }, [blueprint.id]);

  // Active focus node: hover takes priority when unlocked; locked stays pinned
  const focusNodeId =
    hoveredCell?.courseId ?? hoveredNodeId ?? lockedNodeId ?? null;

  const traced = useMemo(() => {
    if (!focusNodeId) return null;
    const base = traceConnectedSubgraph(graph, focusNodeId);
    if (hoveredCell) {
      base.activeNodes.add(hoveredCell.topicId);
      base.activeNodes.add(hoveredCell.courseId);
      base.activeEdges.add(`${hoveredCell.topicId}=>${hoveredCell.courseId}`);
    }
    return base;
  }, [graph, focusNodeId, hoveredCell]);

  const registerNodeRef = useCallback(
    (id: string) => (el: HTMLElement | null) => {
      nodeRefs.current[id] = el;
    },
    []
  );

  // Measure live DOM boxes and build smooth tapered SVG cubic Bezier Sankey ribbons
  const recomputeRibbons = useCallback(() => {
    const container = stageRef.current;
    if (!container) return;

    const cRect = container.getBoundingClientRect();
    const width = Math.max(container.scrollWidth, Math.round(cRect.width));
    const height = Math.max(container.scrollHeight, Math.round(cRect.height));
    setSvgSize({ width, height });

    const computed: RibbonPath[] = [];

    for (const edge of graph.edges) {
      const fromEl = nodeRefs.current[edge.from];
      const toEl = nodeRefs.current[edge.to];
      if (!fromEl || !toEl) continue;

      const fRect = fromEl.getBoundingClientRect();
      const tRect = toEl.getBoundingClientRect();

      const x1 = fRect.right - cRect.left + container.scrollLeft;
      const y1Mid = fRect.top - cRect.top + fRect.height / 2 + container.scrollTop;
      const x2 = tRect.left - cRect.left + container.scrollLeft;
      const y2Mid = tRect.top - cRect.top + tRect.height / 2 + container.scrollTop;

      if (x2 <= x1 + 4) continue;

      const halfStart = Math.max(2.2, Math.min(7.5, fRect.height * 0.14 * edge.strength));
      const halfEnd = Math.max(1.8, Math.min(6.0, tRect.height * 0.12 * edge.strength));
      const dx = Math.max(28, (x2 - x1) * 0.46);

      const d = [
        `M ${x1.toFixed(1)},${(y1Mid - halfStart).toFixed(1)}`,
        `C ${(x1 + dx).toFixed(1)},${(y1Mid - halfStart).toFixed(1)} ${(x2 - dx).toFixed(1)},${(y2Mid - halfEnd).toFixed(1)} ${x2.toFixed(1)},${(y2Mid - halfEnd).toFixed(1)}`,
        `L ${x2.toFixed(1)},${(y2Mid + halfEnd).toFixed(1)}`,
        `C ${(x2 - dx).toFixed(1)},${(y2Mid + halfEnd).toFixed(1)} ${(x1 + dx).toFixed(1)},${(y1Mid + halfStart).toFixed(1)} ${x1.toFixed(1)},${(y1Mid + halfStart).toFixed(1)}`,
        "Z",
      ].join(" ");

      computed.push({
        id: edge.id,
        d,
        gradientId: gradientForStage(edge.stage),
        stage: edge.stage,
        strength: edge.strength,
      });
    }

    setRibbons(computed);
  }, [graph]);

  useLayoutEffect(() => {
    recomputeRibbons();
    const timer = window.setTimeout(recomputeRibbons, 120);
    const ro = new ResizeObserver(() => recomputeRibbons());
    if (stageRef.current) ro.observe(stageRef.current);
    window.addEventListener("resize", recomputeRibbons);
    return () => {
      window.clearTimeout(timer);
      ro.disconnect();
      window.removeEventListener("resize", recomputeRibbons);
    };
  }, [recomputeRibbons, deckMode, showFormula]);

  function isNodeDimmed(id: string) {
    return Boolean(traced && !traced.activeNodes.has(id));
  }

  function isNodeHighlighted(id: string) {
    return Boolean(traced && traced.activeNodes.has(id));
  }

  // Resolve focused node metadata for the precision inspector bar below the stage
  const focusedDetail = useMemo(() => {
    const targetId = focusNodeId;
    if (!targetId) return null;

    const layer = graph.layers.find((l) => l.id === targetId);
    if (layer) {
      return {
        badge: `TIER ${layer.roman} · ${layer.layerRange}`,
        title: layer.label,
        subtitle: layer.layerTitles.join(" · "),
        body: `Spans ${layer.linkedPhaseKeys.length} phase(s) in ${blueprint.title} and anchors downstream topics, courses, and canonical books.`,
        phaseKey: layer.linkedPhaseKeys[0],
        url: null as string | null,
      };
    }

    const phase = graph.phases.find((p) => p.id === targetId);
    if (phase) {
      return {
        badge: `PHASE 0${phase.orderNum} · ${phase.duration}`,
        title: phase.title,
        subtitle: `Paired Course: ${phase.pairedCourseTitle} · Book: ${phase.pairedBookTitle}`,
        body: `${phase.prerequisiteFrom} — ${phase.whyNotSkip}`,
        phaseKey: phase.phaseKey,
        url: null as string | null,
      };
    }

    const topic = graph.topics.find((t) => t.id === targetId);
    if (topic) {
      return {
        badge: `SYLLABUS TOPIC · PHASE 0${topic.phaseNum}`,
        title: topic.label,
        subtitle: topic.isPrerequisite
          ? "Foundational Prerequisite Concept"
          : "Core Applied Syllabus Subject",
        body: topic.detail,
        phaseKey: topic.phaseKey,
        url: null as string | null,
      };
    }

    const course = graph.courses.find((c) => c.id === targetId);
    if (course) {
      return {
        badge: `${course.platformBadge} · MATCH ${course.dynamicScore}/100 (${course.normalizedShare}% SHARE)`,
        title: course.title,
        subtitle: `${course.instructor} · ${course.duration} · ${course.cost} · ${course.style}`,
        body: course.verdictSummary,
        phaseKey: null as string | null,
        url: course.url,
      };
    }

    const cat = graph.categories.find((c) => c.id === targetId);
    if (cat) {
      return {
        badge: `CATEGORY TRACK · #1 WINNER: ${cat.topCourseTitle} (${cat.topScore}/100)`,
        title: cat.label,
        subtitle: cat.description,
        body: `Traced all courses, topics, and segregated resources optimized for ${cat.label}.`,
        phaseKey: null as string | null,
        url: null as string | null,
      };
    }

    const res = graph.resources.find((r) => r.id === targetId);
    if (res) {
      return {
        badge: `${res.category.toUpperCase()} · ${res.phaseLabel} · ${res.cost}`,
        title: res.title,
        subtitle: `${res.provider} · Fit: ${res.purposeFit}`,
        body: res.desc,
        phaseKey: res.linkedPhaseKey,
        url: res.url,
      };
    }

    return null;
  }, [focusNodeId, graph, blueprint.title]);

  const winnerCourse = graph.courses[0];

  return (
    <div className="relative space-y-4">
      {/* ================================================================= */}
      {/* TOP TRANSFORMER-EXPLAINER STYLE INTERACTIVE CONTROL HEADER        */}
      {/* ================================================================= */}
      <section className="rounded-[14px] border border-[#e6e7ec] bg-white px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.025)]">
        <div className="flex flex-col justify-between gap-3 xl:flex-row xl:items-center">
          {/* Left: Brand-style Explainer Kicker & Live Category Track Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#7E3AF2]/[0.1] px-2.5 py-1 font-mono text-[10.5px] font-bold tracking-wider text-[#6C2BD9]">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
              FLOW EXPLAINER
            </span>

            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  { id: "all", label: "All Categories" },
                  { id: "career", label: "Career" },
                  { id: "builder", label: "Technical" },
                  { id: "academic", label: "Mastery" },
                  { id: "mental-map", label: "Mental Map" },
                  { id: "rapid", label: "30-Day" },
                ] as const
              ).map((cat) => {
                const active = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition",
                      active
                        ? "border-[#7E3AF2] bg-[#7E3AF2] text-white shadow-[0_1px_3px_rgba(126,58,242,0.28)]"
                        : "border-[#e4e4e7] bg-[#fafafa] text-[#52525b] hover:border-[#c4b5fd] hover:text-[#6C2BD9]"
                    )}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Transformer-style Theory <-> Hands-On Slider + Formula Toggle */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-[10px] border border-[#eceef2] bg-[#fafbfc] px-3 py-1.5">
              <SlidersHorizontal
                className="h-3.5 w-3.5 text-[#7E3AF2]"
                strokeWidth={1.8}
              />
              <span className="font-mono text-[10px] font-medium text-[#6b7280]">
                Theory
              </span>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={handsOnBias}
                onChange={(e) => setHandsOnBias(Number(e.target.value))}
                aria-label="Balance course ranking between Theory Depth and Hands-On Practice"
                className="h-1.5 w-24 cursor-pointer accent-[#7E3AF2]"
              />
              <span className="font-mono text-[10px] font-medium text-[#6b7280]">
                Hands-On
              </span>
              <span className="ml-0.5 rounded bg-[#7E3AF2]/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#6C2BD9]">
                {handsOnBias}%
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowFormula((v) => !v)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-[9px] border px-2.5 text-[11.5px] font-medium transition",
                showFormula
                  ? "border-[#7E3AF2] bg-[#f5f3ff] text-[#6C2BD9]"
                  : "border-[#e4e4e7] bg-white text-[#3f3f46] hover:border-[#c4b5fd]"
              )}
            >
              <HelpCircle className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span>Scoring Math</span>
            </button>

            {lockedNodeId && (
              <button
                type="button"
                onClick={() => setLockedNodeId(null)}
                className="inline-flex h-8 items-center gap-1 rounded-[9px] border border-[#e4e4e7] bg-[#f8f9fa] px-2.5 text-[11.5px] font-medium text-[#18181b] hover:bg-[#fbebe8] hover:text-[#c2372b]"
              >
                <RotateCcw className="h-3 w-3" />
                Unlock Trace
              </button>
            )}
          </div>
        </div>

        {/* Inline Transformer-Explainer Style Scoring Formula Popover */}
        {showFormula && winnerCourse && (
          <div className="mt-3 rounded-[12px] border border-[#dcd7fe] bg-[#faf8ff] p-4 text-[12px]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#6C2BD9]">
                  PROBABILITY &amp; RANKING FORMULA · HOW #1 COURSE IS CHOSEN
                </div>
                <p className="mt-1 text-[#3f3f46]">
                  Just like Transformer Explainer&apos;s Softmax probability
                  normalization, each course&apos;s raw rubric score is weighted
                  by your selected Category and Theory↔Hands-On slider (
                  <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-[#6C2BD9]">
                    bias = {handsOnBias}%
                  </code>
                  ), then normalized with temperature{" "}
                  <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-[#6C2BD9]">
                    T = 6.5
                  </code>
                  :
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFormula(false)}
                className="rounded-md p-1 text-[#71717a] hover:bg-white"
                aria-label="Close formula card"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-3">
              <div className="rounded-[10px] border border-[#e9e5ff] bg-white p-3 font-mono text-[11px] text-[#3f3f46]">
                <div className="text-[9.5px] font-semibold uppercase text-[#71717a]">
                  1. Composite Fit Score
                </div>
                <div className="mt-1 text-[#18181b]">
                  S = 0.65·PurposeFit + 0.35·Rubric + Δ(Slider)
                </div>
              </div>
              <div className="rounded-[10px] border border-[#e9e5ff] bg-white p-3 font-mono text-[11px] text-[#3f3f46]">
                <div className="text-[9.5px] font-semibold uppercase text-[#71717a]">
                  2. Softmax Match Share
                </div>
                <div className="mt-1 text-[#18181b]">
                  P(c) = exp(S_c / T) / Σ exp(S_j / T)
                </div>
              </div>
              <div className="rounded-[10px] border border-[#dcd7fe] bg-[#f5f3ff] p-3 font-mono text-[11px]">
                <div className="text-[9.5px] font-semibold uppercase text-[#6C2BD9]">
                  3. Current #1 Sampled Pick
                </div>
                <div className="mt-1 font-bold text-[#6C2BD9]">
                  {winnerCourse.shortTitle} → {winnerCourse.dynamicScore}/100 (
                  {winnerCourse.normalizedShare}%)
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ================================================================= */}
      {/* PURE WHITE TRANSFORMER-STYLE 6-STAGE INTERACTIVE FLOW STAGE       */}
      {/* ================================================================= */}
      <div className="flex items-center justify-between rounded-[10px] border border-[#e5e7eb] bg-[#fafbfc] px-3 py-1.5 font-mono text-[10.5px] text-[#52525b] xl:hidden">
        <span>6-Stage Interactive Flow Canvas</span>
        <span className="font-semibold text-[#104bff]">Swipe horizontally →</span>
      </div>
      <section className="overflow-x-auto rounded-[16px] border border-[#e5e7eb] bg-white shadow-[0_2px_14px_rgba(15,23,42,0.035)]">
        <div
          ref={stageRef}
          className="relative min-w-[1100px] px-4 py-5"
        >
          {/* SVG SANKEY BEZIER RIBBON LAYER (EXACT TRANSFORMER EXPLAINER GRAMMAR) */}
          <svg
            width={svgSize.width}
            height={svgSize.height}
            className="pointer-events-none absolute left-0 top-0 z-10 overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="grad-slate-blue" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#CBD5E1" />
                <stop offset="100%" stopColor="#93C5FD" />
              </linearGradient>
              <linearGradient id="grad-blue-mint" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#93C5FD" />
                <stop offset="100%" stopColor="#6EE7B7" />
              </linearGradient>
              <linearGradient id="grad-mint-purple" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#86EFAC" />
                <stop offset="100%" stopColor="#C4B5FD" />
              </linearGradient>
              <linearGradient id="grad-purple-indigo" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#C4B5FD" />
                <stop offset="100%" stopColor="#A5B4FC" />
              </linearGradient>
              <linearGradient id="grad-indigo-amber" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#A5B4FC" />
                <stop offset="100%" stopColor="#FCD34D" />
              </linearGradient>
            </defs>

            {ribbons.map((r) => {
              const isTraced = traced ? traced.activeEdges.has(r.id) : false;
              const opacity = traced
                ? isTraced
                  ? 0.78
                  : 0.05
                : Math.min(0.42, 0.18 + r.strength * 0.24);
              return (
                <path
                  key={r.id}
                  d={r.d}
                  fill={r.gradientId}
                  fillOpacity={opacity}
                  stroke={isTraced ? "#7E3AF2" : "none"}
                  strokeOpacity={isTraced ? 0.32 : 0}
                  strokeWidth={isTraced ? 0.8 : 0}
                  style={{ transition: "fill-opacity 180ms ease" }}
                />
              );
            })}
          </svg>

          {/* STAGE PIPELINE BOUNDING FRAME LABEL (Transformer Block aesthetic) */}
          <div className="relative z-20 mb-4 flex items-center justify-between border-b border-[#f1f2f5] pb-3">
            <div className="flex items-center gap-2 text-[11px] text-[#6b7280]">
              <span className="inline-flex h-2 w-2 rounded-full bg-[#7E3AF2]" />
              <span>
                <strong className="font-semibold text-[#111827]">
                  End-to-End Learning Flow
                </strong>{" "}
                — Hover any box or matrix dot to trace connected ribbons. Click
                any card to jump straight to its respective section &amp; card.
              </span>
            </div>
            <div className="flex items-center gap-3 font-mono text-[10px] text-[#6b7280]">
              <span className="inline-flex items-center gap-1">
                <i className="h-2.5 w-2.5 rounded-full bg-[#6C2BD9]" /> Deep
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2.5 w-2.5 rounded-full bg-[#10B981]" /> Core
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" /> Brief
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2.5 w-2.5 rounded-full bg-[#E5E7EB]" /> None
              </span>
            </div>
          </div>

          {/* 6 HORIZONTAL FLOW COLUMNS */}
          <div className="relative z-20 grid grid-cols-[136px_156px_174px_256px_186px_178px] items-start justify-between gap-4">
            {/* =========================================================== */}
            {/* COLUMN 1: STACKED LAYERS (SLATE EMBEDDING STYLE)            */}
            {/* =========================================================== */}
            <div className="space-y-2.5">
              <div className="pb-1">
                <div className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                  01 · STACK
                </div>
                <div className="text-[13.5px] font-semibold text-[#374151]">
                  Layers
                </div>
              </div>

              <div className="space-y-2.5 pt-2">
                {graph.layers.map((layer) => {
                  return (
                    <button
                      key={layer.id}
                      ref={registerNodeRef(layer.id)}
                      type="button"
                      onMouseEnter={() => setHoveredNodeId(layer.id)}
                      onMouseLeave={() => setHoveredNodeId(null)}
                      onClick={() => onJumpToLayer(layer.primaryLayerNum)}
                      title={`Open Tier ${layer.roman} (Layer ${layer.primaryLayerNum}) in Visual Blueprint`}
                      className={cn(
                        "group relative flex w-full cursor-pointer items-stretch justify-between gap-2 rounded-[9px] border bg-white p-2.5 text-left transition-all",
                        isNodeDimmed(layer.id) && "opacity-25",
                        isNodeHighlighted(layer.id)
                          ? "border-[#64748B] shadow-[0_2px_10px_rgba(100,116,139,0.16)]"
                          : "border-[#E5E7EB] hover:border-[#64748B]"
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1 font-mono text-[9.5px] font-bold text-[#64748B]">
                          <span>
                            TIER {layer.roman} · {layer.layerRange}
                          </span>
                          <ArrowUpRight className="h-3 w-3 opacity-0 transition group-hover:opacity-100" />
                        </div>
                        <div className="mt-0.5 text-[11.5px] font-semibold leading-snug text-[#1F2937] group-hover:text-[#104bff]">
                          {layer.label
                            .toLowerCase()
                            .replace(/\b\w/g, (c) => c.toUpperCase())}
                        </div>
                      </div>
                      {/* Vertical Slate Embedding Vector Bar */}
                      <span
                        className="w-2.5 shrink-0 rounded-[4px] bg-[#E5E7EB] transition-colors group-hover:bg-[#64748B]"
                        style={{
                          backgroundImage: isNodeHighlighted(layer.id)
                            ? "repeating-linear-gradient(180deg, #64748B 0px, #64748B 3px, #CBD5E1 3px, #CBD5E1 6px)"
                            : undefined,
                        }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* =========================================================== */}
            {/* COLUMN 2: SEQUENCED PHASES (SKY BLUE Q-VECTOR STYLE)        */}
            {/* =========================================================== */}
            <div className="space-y-2">
              <div className="pb-1">
                <div className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#3F83F8]">
                  02 · SEQUENCE
                </div>
                <div className="text-[13.5px] font-semibold text-[#1D4ED8]">
                  Phases
                </div>
              </div>

              <div className="space-y-2 pt-1">
                {graph.phases.map((phase) => {
                  const pct =
                    phase.moduleCount === 0
                      ? 0
                      : Math.round(
                          (phase.completedCount / phase.moduleCount) * 100
                        );
                  return (
                    <button
                      key={phase.id}
                      ref={registerNodeRef(phase.id)}
                      type="button"
                      onMouseEnter={() => setHoveredNodeId(phase.id)}
                      onMouseLeave={() => setHoveredNodeId(null)}
                      onClick={() => onJumpToPhase(phase.phaseKey)}
                      title={`Open Phase 0${phase.orderNum} (${phase.title}) breakdown in Visual Blueprint`}
                      className={cn(
                        "group flex w-full cursor-pointer items-stretch justify-between gap-2 rounded-[9px] border bg-white p-2 text-left transition-all",
                        isNodeDimmed(phase.id) && "opacity-25",
                        isNodeHighlighted(phase.id)
                          ? "border-[#3F83F8] bg-[#F5F9FF] shadow-[0_2px_10px_rgba(59,130,246,0.16)]"
                          : "border-[#DBEAFE] hover:border-[#3F83F8]"
                      )}
                    >
                      <span className="w-2 shrink-0 rounded-[4px] bg-[#C3DDFD] group-hover:bg-[#3F83F8]" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between font-mono text-[9.5px] font-bold text-[#2563EB]">
                          <span>PHASE 0{phase.orderNum}</span>
                          <span className="inline-flex items-center gap-0.5 font-normal text-[#6B7280]">
                            {phase.duration}
                            <ArrowUpRight className="h-3 w-3 text-[#2563EB] opacity-0 transition group-hover:opacity-100" />
                          </span>
                        </div>
                        <div className="mt-0.5 truncate text-[11.5px] font-semibold text-[#111827] group-hover:text-[#1D4ED8]">
                          {phase.shortTitle}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5">
                          <div className="h-1 flex-1 overflow-hidden rounded-full bg-[#EFF6FF]">
                            <div
                              className="h-full rounded-full bg-[#3F83F8]"
                              style={{ width: `${Math.max(8, pct)}%` }}
                            />
                          </div>
                          <span className="font-mono text-[9px] text-[#6B7280]">
                            {phase.moduleCount}u
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* =========================================================== */}
            {/* COLUMN 3: TOPICS & SUBJECTS (CORAL / MINT VECTOR PILLS)     */}
            {/* =========================================================== */}
            <div className="space-y-1.5">
              <div className="pb-1">
                <div className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#059669]">
                  03 · SYLLABUS
                </div>
                <div className="text-[13.5px] font-semibold text-[#047857]">
                  Topics &amp; Subjects
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                {graph.topics.map((topic) => {
                  const isPrereq = topic.isPrerequisite;
                  return (
                    <button
                      key={topic.id}
                      ref={registerNodeRef(topic.id)}
                      type="button"
                      onMouseEnter={() => setHoveredNodeId(topic.id)}
                      onMouseLeave={() => setHoveredNodeId(null)}
                      onClick={() => onJumpToPhase(topic.phaseKey)}
                      title={`Jump to ${topic.label} inside Phase 0${topic.phaseNum}`}
                      className={cn(
                        "group flex w-full cursor-pointer items-center justify-between gap-2 rounded-[8px] border px-2.5 py-1.5 text-left transition-all",
                        isNodeDimmed(topic.id) && "opacity-25",
                        isNodeHighlighted(topic.id)
                          ? isPrereq
                            ? "border-[#F87171] bg-[#FEF2F2] shadow-[0_2px_8px_rgba(248,113,113,0.16)]"
                            : "border-[#10B981] bg-[#ECFDF5] shadow-[0_2px_8px_rgba(16,185,129,0.16)]"
                          : "border-[#E5E7EB] bg-white hover:border-[#10B981]"
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[11px] font-medium text-[#1F2937] group-hover:text-[#047857]">
                          {topic.label}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <ArrowUpRight className="h-3 w-3 text-[#059669] opacity-0 transition group-hover:opacity-100" />
                        <span
                          className={cn(
                            "h-4 w-2 rounded-[3px]",
                            isPrereq ? "bg-[#F8B4B4]" : "bg-[#84E1BC]"
                          )}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* =========================================================== */}
            {/* COLUMN 4: STACKED DECK — COURSES & TOPIC×COURSE DOT MATRIX  */}
            {/* =========================================================== */}
            <div className="space-y-2">
              <div className="flex items-end justify-between pb-1">
                <div>
                  <div className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#7E3AF2]">
                    04 · ATTENTION MATRIX
                  </div>
                  <div className="text-[13.5px] font-semibold text-[#6C2BD9]">
                    Courses &amp; Coverage
                  </div>
                </div>
                <div className="inline-flex items-center gap-0.5 rounded-md border border-[#E5E7EB] bg-[#FAF8FF] p-0.5 font-mono text-[9.5px]">
                  <button
                    type="button"
                    onClick={() => setDeckMode("matrix")}
                    className={cn(
                      "rounded px-1.5 py-0.5 transition",
                      deckMode === "matrix"
                        ? "bg-[#7E3AF2] text-white"
                        : "text-[#6B7280]"
                    )}
                  >
                    Matrix
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeckMode("scores")}
                    className={cn(
                      "rounded px-1.5 py-0.5 transition",
                      deckMode === "scores"
                        ? "bg-[#7E3AF2] text-white"
                        : "text-[#6B7280]"
                    )}
                  >
                    Rubric
                  </button>
                </div>
              </div>

              {/* Stacked Paper Deck Container (Signature Transformer Explainer Visual!) */}
              <div className="relative pb-2.5 pr-2">
                {/* Offset background deck sheets */}
                <div
                  className="pointer-events-none absolute inset-0 translate-x-2 translate-y-2 rounded-[13px] border border-[#E9E5FF] bg-[#FAF8FF]"
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute inset-0 translate-x-1 translate-y-1 rounded-[13px] border border-[#DDD6FE] bg-[#FCFBFF]"
                  aria-hidden="true"
                />

                {/* Front Active Attention/Coverage Card */}
                <div className="relative rounded-[13px] border border-[#C4B5FD] bg-white p-3 shadow-[0_4px_16px_rgba(126,58,242,0.08)]">
                  {/* Course Anchor Pills inside the deck */}
                  <div className="space-y-1.5">
                    {graph.courses.map((course) => {
                      return (
                        <button
                          key={course.id}
                          ref={registerNodeRef(course.id)}
                          type="button"
                          onMouseEnter={() => setHoveredNodeId(course.id)}
                          onMouseLeave={() => setHoveredNodeId(null)}
                          onClick={() => onJumpToCourse(course.courseKey)}
                          title={`Inspect full syllabus of ${course.title} in Course Engine`}
                          className={cn(
                            "group flex w-full cursor-pointer items-center justify-between gap-2 rounded-[8px] border px-2.5 py-2 text-left transition-all",
                            isNodeDimmed(course.id) && "opacity-25",
                            isNodeHighlighted(course.id)
                              ? "border-[#7E3AF2] bg-[#F5F3FF]"
                              : course.isWinner
                                ? "border-[#C4B5FD] bg-[#FAF8FF] hover:border-[#7E3AF2]"
                                : "border-[#EDE9FE] bg-white hover:border-[#7E3AF2]"
                          )}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              {course.isWinner && (
                                <Award className="h-3 w-3 shrink-0 text-[#7E3AF2]" />
                              )}
                              <span className="truncate text-[11.5px] font-semibold text-[#111827] group-hover:text-[#6C2BD9]">
                                {course.shortTitle}
                              </span>
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[9.5px] text-[#6B7280]">
                              <span>{course.platform}</span>
                              <span>·</span>
                              <span>{course.cost}</span>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <ArrowUpRight className="h-3 w-3 text-[#7E3AF2] opacity-0 transition group-hover:opacity-100" />
                            <span
                              className={cn(
                                "rounded px-1.5 py-0.5 font-mono text-[10px] font-bold",
                                course.isWinner
                                  ? "bg-[#7E3AF2] text-white"
                                  : "bg-[#EDEBFE] text-[#6C2BD9]"
                              )}
                            >
                              {course.dynamicScore}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Interactive Topic x Course Coverage Dot Matrix (Transformer Dot-Product Matrix!) */}
                  {deckMode === "matrix" ? (
                    <div className="mt-3 border-t border-[#F3F4F6] pt-3">
                      <div className="mb-2 flex items-center justify-between font-mono text-[9.5px] uppercase tracking-wider text-[#6B7280]">
                        <span>Topic × Course Matrix</span>
                        <span>
                          {hoveredCell
                            ? `${hoveredCell.level.toUpperCase()}`
                            : "Hover dots"}
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <div className="space-y-1">
                          {graph.matrix.map((row) => (
                            <div
                              key={row.topicId}
                              className="flex items-center justify-between gap-2"
                            >
                              <span className="w-[122px] truncate text-[9.5px] text-[#6B7280]">
                                {row.topicLabel}
                              </span>
                              <div className="flex items-center gap-2">
                                {row.cells.map((cell) => {
                                  const isCellActive =
                                    hoveredCell?.topicId === row.topicId &&
                                    hoveredCell?.courseId === cell.courseId;
                                  return (
                                    <button
                                      key={cell.courseId}
                                      type="button"
                                      onMouseEnter={() =>
                                        setHoveredCell({
                                          topicId: row.topicId,
                                          courseId: cell.courseId,
                                          topicLabel: row.topicLabel,
                                          courseTitle: cell.courseTitle,
                                          level: cell.level,
                                        })
                                      }
                                      onMouseLeave={() => setHoveredCell(null)}
                                      onClick={() =>
                                        onJumpToCourse(cell.courseKey)
                                      }
                                      title={`${row.topicLabel} × ${cell.courseTitle}: ${cell.level.toUpperCase()} — click to inspect course syllabus`}
                                      className={cn(
                                        "h-3.5 w-3.5 rounded-full transition-transform",
                                        isCellActive &&
                                          "scale-125 ring-2 ring-[#7E3AF2]/50"
                                      )}
                                      style={{
                                        backgroundColor: dotFillForLevel(
                                          cell.level
                                        ),
                                      }}
                                    />
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                      {hoveredCell && (
                        <div className="mt-2 rounded-md border border-[#E9E5FF] bg-[#FAF8FF] px-2 py-1 font-mono text-[9.5px] text-[#4C1D95]">
                          {hoveredCell.courseTitle} →{" "}
                          <strong>{hoveredCell.level.toUpperCase()}</strong> on{" "}
                          {hoveredCell.topicLabel}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="mt-3 space-y-2 border-t border-[#F3F4F6] pt-3">
                      <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#6B7280]">
                        4-Dimension Rubric Vectors
                      </div>
                      {graph.courses.map((c) => (
                        <div key={c.id} className="space-y-0.5">
                          <div className="flex justify-between font-mono text-[9.5px] text-[#374151]">
                            <span className="truncate">{c.shortTitle}</span>
                            <span>
                              C:{c.metrics.coverage} D:{c.metrics.depth} H:
                              {c.metrics.handsOn}
                            </span>
                          </div>
                          <div className="grid grid-cols-4 gap-1">
                            <div className="h-1.5 rounded-full bg-[#104bff]" style={{ opacity: c.metrics.coverage / 100 }} />
                            <div className="h-1.5 rounded-full bg-[#7E3AF2]" style={{ opacity: c.metrics.depth / 100 }} />
                            <div className="h-1.5 rounded-full bg-[#10B981]" style={{ opacity: c.metrics.handsOn / 100 }} />
                            <div className="h-1.5 rounded-full bg-[#F59E0B]" style={{ opacity: c.metrics.visual / 100 }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* =========================================================== */}
            {/* COLUMN 5: BEST COURSE PROBABILITIES + CATEGORY LINKAGE      */}
            {/* =========================================================== */}
            <div className="space-y-3">
              {/* Top Half: Transformer-Style Ranked Probability Bars */}
              <div className="rounded-[12px] border border-[#E9E5FF] bg-[#FCFBFF] p-3">
                <div className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#7E3AF2]">
                  05A · BEST PICKS
                </div>
                <div className="text-[13px] font-semibold text-[#111827]">
                  Match Probabilities
                </div>

                <div className="mt-2.5 space-y-2">
                  {graph.courses.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onMouseEnter={() => setHoveredNodeId(c.id)}
                      onMouseLeave={() => setHoveredNodeId(null)}
                      onClick={() => onJumpToCourse(c.courseKey)}
                      title={`Inspect ${c.shortTitle} full syllabus in Course Engine`}
                      className={cn(
                        "group block w-full cursor-pointer rounded-md px-1 py-0.5 text-left transition hover:bg-[#F5F3FF]",
                        isNodeDimmed(c.id) && "opacity-30"
                      )}
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span
                          className={cn(
                            "truncate",
                            c.isWinner
                              ? "font-bold text-[#6C2BD9]"
                              : "font-medium text-[#4B5563]"
                          )}
                        >
                          {c.shortTitle}
                        </span>
                        <span
                          className={cn(
                            "ml-1 shrink-0 font-mono text-[10.5px]",
                            c.isWinner
                              ? "font-bold text-[#6C2BD9]"
                              : "text-[#9CA3AF]"
                          )}
                        >
                          {c.normalizedShare}%
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#F3F4F6]">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.min(100, Math.max(8, c.normalizedShare * 1.9))}%`,
                            backgroundColor: c.isWinner ? "#7E3AF2" : "#D1D5DB",
                          }}
                        />
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Bottom Half: Category-Wise Linkage Nodes */}
              <div className="space-y-1.5">
                <div className="px-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#4F46E5]">
                  05B · CATEGORY LINKAGE
                </div>
                {graph.categories.map((cat) => {
                  return (
                    <button
                      key={cat.id}
                      ref={registerNodeRef(cat.id)}
                      type="button"
                      onMouseEnter={() => setHoveredNodeId(cat.id)}
                      onMouseLeave={() => setHoveredNodeId(null)}
                      onClick={() => onJumpToCategory(cat.purposeId)}
                      title={`Switch purpose to ${cat.label} and open Best-Fit Matrix in Course Engine`}
                      className={cn(
                        "group flex w-full cursor-pointer items-center justify-between gap-2 rounded-[9px] border bg-white px-2.5 py-2 text-left transition-all",
                        isNodeDimmed(cat.id) && "opacity-25",
                        isNodeHighlighted(cat.id)
                          ? "border-[#4F46E5] bg-[#EEF2FF] shadow-[0_2px_8px_rgba(79,70,229,0.16)]"
                          : "border-[#E0E7FF] hover:border-[#4F46E5]"
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1 text-[11.5px] font-semibold text-[#1E1B4B] group-hover:text-[#4F46E5]">
                          <span>{cat.shortTag}</span>
                          <ArrowUpRight className="h-3 w-3 opacity-0 transition group-hover:opacity-100" />
                        </div>
                        <div className="truncate font-mono text-[9.5px] text-[#4F46E5]">
                          ★ {cat.topCourseTitle} ({cat.topScore})
                        </div>
                      </div>
                      <span className="h-5 w-1.5 shrink-0 rounded-full bg-[#A5B4FC]" />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* =========================================================== */}
            {/* COLUMN 6: SEGREGATED BOOKS & RESOURCES                      */}
            {/* =========================================================== */}
            <div className="space-y-1.5">
              <div className="pb-1">
                <div className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#D97706]">
                  06 · ECOSYSTEM
                </div>
                <div className="text-[13.5px] font-semibold text-[#92400E]">
                  Books &amp; Resources
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                {graph.resources.map((res) => {
                  const catTone =
                    res.category === "book"
                      ? "bg-[#FEF3C7] text-[#B45309]"
                      : res.category === "visual"
                        ? "bg-[#CCFBF1] text-[#0F766E]"
                        : res.category === "article"
                          ? "bg-[#E0E7FF] text-[#4338CA]"
                          : "bg-[#FCE7F3] text-[#BE185D]";

                  return (
                    <button
                      key={res.id}
                      ref={registerNodeRef(res.id)}
                      type="button"
                      onMouseEnter={() => setHoveredNodeId(res.id)}
                      onMouseLeave={() => setHoveredNodeId(null)}
                      onClick={() =>
                        onJumpToResource(res.resourceId, res.category)
                      }
                      title={`Open ${res.title} card in Resources`}
                      className={cn(
                        "group flex w-full cursor-pointer items-center justify-between gap-2 rounded-[8px] border bg-white px-2.5 py-1.5 text-left transition-all",
                        isNodeDimmed(res.id) && "opacity-25",
                        isNodeHighlighted(res.id)
                          ? "border-[#F59E0B] bg-[#FFFBEB] shadow-[0_2px_8px_rgba(245,158,11,0.16)]"
                          : "border-[#E5E7EB] hover:border-[#F59E0B]"
                      )}
                    >
                      <span
                        className={cn(
                          "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded",
                          catTone
                        )}
                      >
                        {res.category === "book" ? (
                          <BookMarked className="h-3 w-3" />
                        ) : res.category === "visual" ? (
                          <Eye className="h-3 w-3" />
                        ) : res.category === "article" ? (
                          <FileText className="h-3 w-3" />
                        ) : (
                          <Wrench className="h-3 w-3" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[11px] font-semibold text-[#1F2937] group-hover:text-[#B45309]">
                          {res.title}
                        </div>
                        <div className="flex items-center justify-between gap-1 font-mono text-[9px] uppercase text-[#6B7280]">
                          <span>
                            {res.category} · {res.phaseLabel}
                          </span>
                          <ArrowUpRight className="h-3 w-3 text-[#D97706] opacity-0 transition group-hover:opacity-100" />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* LIVE SIGNAL PATH INSPECTOR CARD (BELOW THE VISUALIZATION STAGE)   */}
      {/* ================================================================= */}
      <section className="rounded-[14px] border border-[#e6e7ec] bg-white p-4">
        {focusedDetail ? (
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#7E3AF2]/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#6C2BD9]">
                  {focusedDetail.badge}
                </span>
                {traced && (
                  <span className="font-mono text-[10.5px] text-[#6B7280]">
                    {traced.activeNodes.size} connected nodes ·{" "}
                    {traced.activeEdges.size} linked paths highlighted
                  </span>
                )}
              </div>
              <h3 className="text-[15px] font-semibold text-[#111827]">
                {focusedDetail.title}
              </h3>
              <div className="text-[12px] font-medium text-[#4B5563]">
                {focusedDetail.subtitle}
              </div>
              <p className="max-w-3xl text-[12.5px] leading-relaxed text-[#6B7280]">
                {focusedDetail.body}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {focusedDetail.url && (
                <a
                  href={focusedDetail.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-[9px] bg-[#7E3AF2] px-3.5 text-[12px] font-medium text-white transition hover:bg-[#6C2BD9]"
                >
                  Open Resource
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
              {focusedDetail.phaseKey && (
                <button
                  type="button"
                  onClick={() => onJumpToPhase(focusedDetail.phaseKey!)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[9px] border border-[#e4e4e7] bg-[#f8f9fa] px-3.5 text-[12px] font-medium text-[#18181b] transition hover:border-[#104bff] hover:text-[#104bff]"
                >
                  Open Linked Phase
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5 text-[12.5px] text-[#52525b]">
              <GraduationCap className="h-4 w-4 text-[#7E3AF2]" strokeWidth={1.8} />
              <span>
                <strong className="font-semibold text-[#111827]">
                  Interactive Trace Ready:
                </strong>{" "}
                Hover or click any Layer, Phase, Topic, Matrix Dot, Course,
                Category (`Career`, `Technical`, `Mastery`), or Book/Resource to
                trace its full upstream and downstream path.
              </span>
            </div>
            <span className="shrink-0 font-mono text-[11px] text-[#6C2BD9]">
              {graph.edges.length} live links mapped
            </span>
          </div>
        )}
      </section>

      {/* ================================================================= */}
      {/* FLOATING TEXTBOOK GUIDE FAB & POPOVER (TRANSFORMER EXPLAINER UI)  */}
      {/* ================================================================= */}
      <div className="fixed bottom-3 right-3 z-30 flex flex-col items-end gap-2.5 sm:bottom-5 sm:right-5">
        {guideOpen && (
          <div className="w-[min(330px,calc(100vw-24px))] rounded-[15px] border border-[#E5E7EB] bg-white p-4 shadow-[0_12px_36px_rgba(15,23,42,0.16)]">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#4F46E5]">
                Guide {guideStepIdx + 1} / {GUIDE_STEPS.length}
              </span>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="rounded-md p-1 text-[#6B7280] hover:bg-[#F3F4F6]"
                aria-label="Close guide"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-[#EEF2FF]">
              <div
                className="h-full rounded-full bg-[#4F46E5] transition-all"
                style={{
                  width: `${((guideStepIdx + 1) / GUIDE_STEPS.length) * 100}%`,
                }}
              />
            </div>
            <h4 className="mt-3 text-[14px] font-semibold text-[#111827]">
              {GUIDE_STEPS[guideStepIdx].title}
            </h4>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#4B5563]">
              {GUIDE_STEPS[guideStepIdx].body}
            </p>
            <div className="mt-3.5 flex items-center justify-between border-t border-[#F3F4F6] pt-2.5">
              <button
                type="button"
                disabled={guideStepIdx === 0}
                onClick={() => setGuideStepIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] px-2.5 py-1 text-[11.5px] font-medium text-[#374151] hover:bg-[#F9FAFB] disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <button
                type="button"
                disabled={guideStepIdx === GUIDE_STEPS.length - 1}
                onClick={() =>
                  setGuideStepIdx((i) =>
                    Math.min(GUIDE_STEPS.length - 1, i + 1)
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg bg-[#4F46E5] px-2.5 py-1 text-[11.5px] font-medium text-white hover:bg-[#4338CA] disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setGuideOpen((v) => !v)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#4F46E5] text-white shadow-[0_6px_20px_rgba(79,70,229,0.42)] transition hover:scale-105 hover:bg-[#4338CA]"
          title="Toggle Flow Explainer walkthrough guide"
          aria-label="Toggle Flow Explainer walkthrough guide"
        >
          <BookOpen className="h-5 w-5" strokeWidth={1.9} />
        </button>
      </div>
    </div>
  );
}
