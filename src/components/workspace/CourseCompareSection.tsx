"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Compass,
  Grid3x3,
  Sparkles,
  Table2,
} from "lucide-react";
import {
  buildCourseFullSyllabus,
  getPurposeMeta,
  rankCoursesForPurpose,
} from "@/lib/recommendation-engine";
import {
  LEARNING_PURPOSES,
  type CoverageLevel,
  type SkillBlueprintDTO,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type SortKey = "purpose" | "coverage" | "depth" | "handsOn" | "visual";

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

function HeatCell({ level }: { level: CoverageLevel }) {
  if (level === "deep") {
    return (
      <span className="inline-flex min-w-[66px] items-center justify-center rounded-md bg-[#104bff]/[0.12] px-2 py-1 font-mono text-[10.5px] font-semibold text-[#104bff]">
        Deep
      </span>
    );
  }
  if (level === "core") {
    return (
      <span className="inline-flex min-w-[66px] items-center justify-center rounded-md bg-[#1f9e68]/[0.12] px-2 py-1 font-mono text-[10.5px] font-medium text-[#16794a]">
        Core
      </span>
    );
  }
  if (level === "brief") {
    return (
      <span className="inline-flex min-w-[66px] items-center justify-center rounded-md bg-[#d97706]/[0.12] px-2 py-1 font-mono text-[10.5px] font-medium text-[#b45309]">
        Brief
      </span>
    );
  }
  return (
    <span className="inline-flex min-w-[66px] items-center justify-center rounded-md bg-[#f4f4f6] px-2 py-1 font-mono text-[10.5px] text-[#a1a1aa]">
      —
    </span>
  );
}

export function CourseCompareSection({
  blueprint,
  focusedCourseKey = null,
  focusTarget = null,
}: {
  blueprint: SkillBlueprintDTO;
  focusedCourseKey?: string | null;
  focusTarget?: "syllabus" | "matrix" | null;
}) {
  const [platformFilter, setPlatformFilter] = useState<string>("All");
  const [sortKey, setSortKey] = useState<SortKey>("purpose");
  const [inspectedCourseKey, setInspectedCourseKey] = useState<string | null>(
    focusedCourseKey
  );

  useEffect(() => {
    if (focusedCourseKey) {
      setInspectedCourseKey(focusedCourseKey);
    }
    if (focusTarget === "syllabus" || focusedCourseKey) {
      setTimeout(() => {
        const el = document.getElementById("course-syllabus-inspector");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    } else if (focusTarget === "matrix") {
      setTimeout(() => {
        const el = document.getElementById("course-best-fit-matrix");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    }
  }, [focusedCourseKey, focusTarget]);

  const purposeMeta = getPurposeMeta(blueprint.selectedPurpose);

  const rankedAll = useMemo(
    () =>
      rankCoursesForPurpose(
        blueprint.courses,
        blueprint.selectedPurpose,
        blueprint.heatmapTopics
      ),
    [blueprint.courses, blueprint.selectedPurpose, blueprint.heatmapTopics]
  );

  const winner = rankedAll[0];

  const inspectedCourse = useMemo(() => {
    if (inspectedCourseKey) {
      const found = blueprint.courses.find(
        (c) => c.courseKey === inspectedCourseKey
      );
      if (found) return found;
    }
    return winner?.course ?? blueprint.courses[0];
  }, [inspectedCourseKey, blueprint.courses, winner]);

  const fullSyllabus = useMemo(
    () =>
      inspectedCourse
        ? buildCourseFullSyllabus(blueprint, inspectedCourse)
        : null,
    [blueprint, inspectedCourse]
  );

  // Best course per learning purpose (for highlighting winners in Best-Fit Matrix)
  const topCourseByPurpose = useMemo(() => {
    const map: Record<string, string> = {};
    LEARNING_PURPOSES.forEach((p) => {
      const top = rankCoursesForPurpose(
        blueprint.courses,
        p.id,
        blueprint.heatmapTopics
      )[0];
      if (top) map[p.id] = top.course.courseKey;
    });
    return map;
  }, [blueprint.courses, blueprint.heatmapTopics]);

  const platforms = useMemo(() => {
    const unique = Array.from(new Set(blueprint.courses.map((c) => c.platform)));
    return ["All", ...unique];
  }, [blueprint.courses]);

  const filteredSorted = useMemo(() => {
    const base =
      platformFilter === "All"
        ? rankedAll
        : rankedAll.filter((r) => r.course.platform === platformFilter);

    return [...base].sort((a, b) => {
      if (sortKey === "purpose") return b.compositeScore - a.compositeScore;
      return b.course.metrics[sortKey] - a.course.metrics[sortKey];
    });
  }, [rankedAll, platformFilter, sortKey]);

  return (
    <div className="space-y-5">
      {/* ================================================================= */}
      {/* 1. #1 BEST COURSE PICK + WHOLE SYLLABUS IT COVERS                 */}
      {/* ================================================================= */}
      {winner && (
        <section className="atlas-card overflow-hidden border-[#104bff]/25 bg-gradient-to-br from-[#f8faff] via-white to-white p-5">
          {/* Best Course Header */}
          <div className="flex flex-col justify-between gap-4 border-b border-[#eceef2] pb-4 lg:flex-row lg:items-start">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#104bff] px-3 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white">
                  <Award className="h-3 w-3" strokeWidth={2} />
                  #1 BEST COURSE PICK FOR {purposeMeta.shortLabel.toUpperCase()}
                </span>
                <span
                  className={cn(
                    "rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-medium",
                    getPlatformPillClass(winner.course.platform)
                  )}
                >
                  {winner.course.platformBadge}
                </span>
                <span className="rounded-full bg-[#f4f4f6] px-2.5 py-0.5 font-mono text-[10.5px] text-[#52525b]">
                  {winner.course.cost} · {winner.course.duration}
                </span>
              </div>

              <h2 className="mt-2.5 text-[21px] font-semibold tracking-[-0.03em] text-[#09090b]">
                {winner.course.title}
              </h2>
              <p className="mt-0.5 text-[13px] text-[#5f5f68]">
                Instructor: {winner.course.instructor} · Teaching Style:{" "}
                <span className="font-medium text-[#18181b]">
                  {winner.course.style}
                </span>
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <div className="rounded-[12px] border border-[#104bff]/20 bg-white px-4 py-2 text-center shadow-[0_1px_3px_rgba(16,75,255,0.06)]">
                <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#71717a]">
                  Match Score
                </div>
                <div className="font-mono text-[22px] font-bold leading-tight text-[#104bff]">
                  {winner.compositeScore}
                  <span className="text-[12px] font-normal text-[#71717a]">
                    /100
                  </span>
                </div>
              </div>
              <a
                href={winner.course.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-11 items-center gap-1.5 rounded-[10px] bg-[#104bff] px-4 text-[13px] font-medium text-white shadow-[0_2px_6px_rgba(16,75,255,0.28)] transition hover:bg-[#0a3ee0]"
              >
                Open Course
                <ArrowUpRight className="h-4 w-4" strokeWidth={1.8} />
              </a>
            </div>
          </div>

          {/* 3-Column Verdict Breakdown */}
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-[11px] border border-[#eceef2] bg-white p-3.5">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#104bff]">
                01 · Syllabus Coverage ({winner.course.metrics.coverage}/100)
              </div>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#3f3f46]">
                {winner.course.verdict.coverage}
              </p>
            </div>
            <div className="rounded-[11px] border border-[#eceef2] bg-white p-3.5">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6a4cf5]">
                02 · Technical Depth ({winner.course.metrics.depth}/100)
              </div>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#3f3f46]">
                {winner.course.verdict.depth}
              </p>
            </div>
            <div className="rounded-[11px] border border-[#eceef2] bg-white p-3.5">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#16794a]">
                03 · Style &amp; Labs ({winner.course.metrics.handsOn}/100)
              </div>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#3f3f46]">
                {winner.course.verdict.style}
              </p>
            </div>
          </div>

          <div className="mt-3.5 flex items-start gap-2 rounded-[10px] bg-[#f4f5f8] px-4 py-2.5 text-[12px] text-[#52525b]">
            <Sparkles
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#104bff]"
              strokeWidth={1.8}
            />
            <span>
              <strong className="font-semibold text-[#18181b]">
                Runner-up guidance:
              </strong>{" "}
              {winner.course.runnerUpNote}
            </span>
          </div>
        </section>
      )}

      {/* ================================================================= */}
      {/* 2. WHOLE SYLLABUS COVERED BY THE RECOMMENDED (OR SELECTED) COURSE */}
      {/* ================================================================= */}
      {fullSyllabus && (
        <section
          id="course-syllabus-inspector"
          className="atlas-card scroll-mt-20 overflow-hidden p-5"
        >
          <div className="flex flex-col justify-between gap-3 border-b border-[#eceef2] pb-4 lg:flex-row lg:items-center">
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#104bff]">
                <BookOpen className="h-3.5 w-3.5" strokeWidth={1.8} />
                COMPLETE COURSE SYLLABUS INSPECTOR
              </div>
              <h3 className="mt-0.5 text-[16.5px] font-semibold tracking-[-0.02em] text-[#18181b]">
                Whole Syllabus Covered by {fullSyllabus.course.shortTitle}
              </h3>
              <p className="mt-0.5 text-[12.5px] text-[#5f5f68]">
                Switch between any compared course below to inspect its exact
                syllabus depth, matched phases, and uncovered gaps.
              </p>
            </div>

            {/* Course Switcher Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {rankedAll.map((item, idx) => {
                const active =
                  item.course.courseKey === fullSyllabus.course.courseKey;
                return (
                  <button
                    key={item.course.courseKey}
                    type="button"
                    onClick={() => setInspectedCourseKey(item.course.courseKey)}
                    className={cn(
                      "rounded-lg border px-2.5 py-1 text-[11.5px] font-medium transition",
                      active
                        ? "border-[#104bff] bg-[#104bff] text-white"
                        : "border-[#e4e4e7] bg-white text-[#3f3f46] hover:border-[#104bff]/40 hover:text-[#104bff]"
                    )}
                  >
                    {idx === 0 ? "★ " : ""}
                    {item.course.shortTitle}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Depth Buckets: Deep / Core / Brief / Gaps with Patch */}
          <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-3">
            {/* Deep + Core Topics */}
            <div className="rounded-[12px] border border-[#e6e7ec] bg-[#fafbfc] p-4 lg:col-span-2">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#104bff]">
                  SYLLABUS TOPICS COVERED (
                  {fullSyllabus.deepTopics.length +
                    fullSyllabus.coreTopics.length +
                    fullSyllabus.briefTopics.length}
                  /{blueprint.heatmapTopics.length})
                </span>
                <span className="font-mono text-[10.5px] text-[#52525b]">
                  {fullSyllabus.deepTopics.length} Deep ·{" "}
                  {fullSyllabus.coreTopics.length} Core ·{" "}
                  {fullSyllabus.briefTopics.length} Brief
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {[
                  ...fullSyllabus.deepTopics,
                  ...fullSyllabus.coreTopics,
                  ...fullSyllabus.briefTopics,
                ].map((item) => (
                  <div
                    key={item.topic}
                    className="flex items-center justify-between gap-2 rounded-[9px] border border-[#e6e7ec] bg-white px-3 py-2 text-[12px]"
                  >
                    <span className="font-medium text-[#18181b]">
                      {item.topic}
                    </span>
                    <HeatCell level={item.level} />
                  </div>
                ))}
              </div>
            </div>

            {/* Uncovered Gaps + Best Patch Course */}
            <div className="rounded-[12px] border border-[#f2e2c8] bg-[#fffaf2] p-4">
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#b45309]">
                <AlertCircle className="h-3.5 w-3.5" strokeWidth={1.8} />
                GAPS TO PATCH ({fullSyllabus.uncoveredTopics.length})
              </div>
              {fullSyllabus.uncoveredTopics.length === 0 ? (
                <p className="mt-2 text-[12.5px] text-[#16794a]">
                  Covers every core syllabus topic in this skill benchmark with
                  zero major omissions.
                </p>
              ) : (
                <div className="mt-2.5 space-y-2">
                  {fullSyllabus.uncoveredTopics.map((gap) => (
                    <div
                      key={gap.topic}
                      className="rounded-[9px] border border-[#f2e2c8] bg-white p-2.5 text-[12px]"
                    >
                      <div className="font-medium text-[#18181b]">
                        {gap.topic}
                      </div>
                      {gap.bestPatchCourse && (
                        <a
                          href={gap.bestPatchCourse.url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-flex items-center gap-1 font-mono text-[10.5px] text-[#104bff] hover:underline"
                        >
                          Patch with {gap.bestPatchCourse.shortTitle}
                          <ArrowUpRight className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Matched Phased Syllabus Units Covered by This Course */}
          <div className="mt-4 space-y-2.5">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5f5f68]">
              PHASED MODULES &amp; SUBJECTS COVERED BY{" "}
              {fullSyllabus.course.shortTitle.toUpperCase()}
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {fullSyllabus.coveredPhases.map((cp) => (
                <div
                  key={cp.phaseKey}
                  className="rounded-[12px] border border-[#e6e7ec] bg-white p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#71717a]">
                      PHASE 0{cp.phaseIndex} · {cp.duration}
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 font-mono text-[9.5px] font-semibold",
                        cp.coverageStrength === "Primary Match"
                          ? "bg-[#104bff]/10 text-[#104bff]"
                          : cp.coverageStrength === "Strong Overlap"
                            ? "bg-[#1f9e68]/10 text-[#16794a]"
                            : "bg-[#f4f4f6] text-[#52525b]"
                      )}
                    >
                      {cp.coverageStrength}
                    </span>
                  </div>
                  <div className="mt-1 text-[14px] font-semibold text-[#18181b]">
                    {cp.phaseTitle}
                  </div>
                  <ul className="mt-2 space-y-1.5 text-[12px] text-[#52525b]">
                    {cp.modules.map((m) => (
                      <li key={m.code} className="flex items-start gap-2">
                        <span className="mt-0.5 shrink-0 rounded bg-[#f1f2f5] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#52525b]">
                          {m.code}
                        </span>
                        <div>
                          <span className="font-medium text-[#18181b]">
                            {m.title}:
                          </span>{" "}
                          {m.concepts}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ================================================================= */}
      {/* 3. BEST-FIT MATRIX SYSTEM (ALL COURSES × WHAT EACH IS BEST FOR)   */}
      {/* ================================================================= */}
      <section
        id="course-best-fit-matrix"
        className="atlas-card scroll-mt-20 overflow-hidden"
      >
        <div className="flex flex-col justify-between gap-2 border-b border-[#eceef2] px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6a4cf5]">
              <Compass className="h-3.5 w-3.5" strokeWidth={1.8} />
              BEST-FIT MATRIX SYSTEM
            </div>
            <h3 className="mt-0.5 text-[16px] font-semibold tracking-[-0.02em] text-[#18181b]">
              All Courses &amp; What Each One Is Best Fit For
            </h3>
          </div>
          <span className="font-mono text-[10.5px] text-[#71717a]">
            ★ marks #1 winner per learning purpose
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] border-collapse text-left text-[12px]">
            <thead>
              <tr className="border-b border-[#eceef2] bg-[#f8f9fa] font-mono text-[10px] uppercase tracking-wider text-[#71717a]">
                <th className="px-4 py-3 font-medium">Course &amp; Platform</th>
                <th className="px-4 py-3 font-medium">Primary Best Fit</th>
                {LEARNING_PURPOSES.map((p) => (
                  <th
                    key={p.id}
                    className={cn(
                      "px-2.5 py-3 text-center font-medium",
                      p.id === blueprint.selectedPurpose &&
                        "bg-[#104bff]/[0.06] text-[#104bff]"
                    )}
                  >
                    {p.shortLabel}
                  </th>
                ))}
                <th className="px-4 py-3 font-medium">When to Choose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0f0f3]">
              {rankedAll.map(({ course }) => (
                <tr key={course.id} className="hover:bg-[#fafbff]">
                  <td className="px-4 py-3 align-top">
                    <div className="font-semibold text-[#18181b]">
                      {course.shortTitle}
                    </div>
                    <span
                      className={cn(
                        "mt-1 inline-block rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-medium",
                        getPlatformPillClass(course.platform)
                      )}
                    >
                      {course.platformBadge}
                    </span>
                  </td>
                  <td className="max-w-[165px] px-4 py-3 align-top font-medium text-[#18181b]">
                    {course.bestFor}
                  </td>
                  {LEARNING_PURPOSES.map((p) => {
                    const score = course.purposeFit[p.id] ?? 80;
                    const isBest = topCourseByPurpose[p.id] === course.courseKey;
                    const isActiveCol = p.id === blueprint.selectedPurpose;
                    return (
                      <td
                        key={p.id}
                        className={cn(
                          "px-2.5 py-3 text-center align-middle font-mono",
                          isActiveCol && "bg-[#104bff]/[0.03]"
                        )}
                      >
                        <span
                          className={cn(
                            "inline-flex min-w-[46px] items-center justify-center rounded-md px-2 py-1 text-[11px]",
                            isBest
                              ? "bg-[#104bff] font-bold text-white shadow-[0_1px_3px_rgba(16,75,255,0.28)]"
                              : score >= 88
                                ? "bg-[#1f9e68]/12 font-semibold text-[#16794a]"
                                : "bg-[#f4f4f6] text-[#52525b]"
                          )}
                        >
                          {isBest ? `★ ${score}` : score}
                        </span>
                      </td>
                    );
                  })}
                  <td className="max-w-[230px] px-4 py-3 align-top text-[11.5px] leading-relaxed text-[#52525b]">
                    {course.verdict.style}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 4. FULL CROSS-PLATFORM COMPARISON (FILTER + CHART + TABLE + MAP)  */}
      {/* ================================================================= */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-1.5">
          {platforms.map((plat) => (
            <button
              key={plat}
              type="button"
              onClick={() => setPlatformFilter(plat)}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-[12px] font-medium transition",
                platformFilter === plat
                  ? "border-[#18181b] bg-[#18181b] text-white"
                  : "border-[#e4e4e7] bg-white text-[#52525b] hover:bg-[#f4f4f6]"
              )}
            >
              {plat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#71717a]">
            Sort by
          </span>
          <select
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as SortKey)}
            className="h-8 rounded-[9px] border border-[#e4e4e7] bg-white px-2.5 text-[12px] font-medium text-[#18181b] outline-none focus:border-[#104bff]"
          >
            <option value="purpose">
              Purpose Match ({purposeMeta.shortLabel})
            </option>
            <option value="coverage">Syllabus Coverage</option>
            <option value="depth">Technical Depth</option>
            <option value="handsOn">Hands-On Practice</option>
            <option value="visual">Visual Intuition</option>
          </select>
        </div>
      </div>

      {/* Multi-Metric Benchmark Chart */}
      <section className="atlas-card p-5">
        <div className="flex flex-col justify-between gap-3 border-b border-[#f0f0f3] pb-4 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#5f5f68]">
              <BarChart3 className="h-3.5 w-3.5" strokeWidth={1.7} />
              MULTI-METRIC BENCHMARK
            </div>
            <h3 className="mt-0.5 text-[16px] font-semibold tracking-[-0.02em] text-[#18181b]">
              Course Evaluation Across 4 Core Dimensions
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11.5px] text-[#52525b]">
            <span className="inline-flex items-center gap-1.5">
              <i className="h-2.5 w-2.5 rounded-full bg-[#104bff]" />
              Coverage
            </span>
            <span className="inline-flex items-center gap-1.5">
              <i className="h-2.5 w-2.5 rounded-full bg-[#6a4cf5]" />
              Depth
            </span>
            <span className="inline-flex items-center gap-1.5">
              <i className="h-2.5 w-2.5 rounded-full bg-[#1f9e68]" />
              Hands-On
            </span>
            <span className="inline-flex items-center gap-1.5">
              <i className="h-2.5 w-2.5 rounded-full bg-[#d97706]" />
              Visual Intuition
            </span>
          </div>
        </div>

        <div className="mt-4 space-y-3.5">
          {filteredSorted.map((item) => {
            const isTop = item.course.id === winner?.course.id;
            return (
              <div
                key={item.course.id}
                className={cn(
                  "rounded-[11px] border p-3.5",
                  isTop
                    ? "border-[#104bff]/30 bg-[#fafcff]"
                    : "border-[#eceef2] bg-white"
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[13.5px] font-semibold text-[#18181b]">
                      {item.course.shortTitle}
                    </span>
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 font-mono text-[10px]",
                        getPlatformPillClass(item.course.platform)
                      )}
                    >
                      {item.course.platform}
                    </span>
                    {isTop && (
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[#104bff]">
                        <CheckCircle2 className="h-3 w-3" /> Top Pick
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[12px] font-semibold text-[#18181b]">
                    {item.compositeScore}/100 match
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    {
                      label: "Coverage",
                      val: item.course.metrics.coverage,
                      color: "#104bff",
                    },
                    {
                      label: "Depth",
                      val: item.course.metrics.depth,
                      color: "#6a4cf5",
                    },
                    {
                      label: "Hands-On",
                      val: item.course.metrics.handsOn,
                      color: "#1f9e68",
                    },
                    {
                      label: "Visual",
                      val: item.course.metrics.visual,
                      color: "#d97706",
                    },
                  ].map((bar) => (
                    <div key={bar.label} className="space-y-1">
                      <div className="flex justify-between font-mono text-[10px] text-[#71717a]">
                        <span>{bar.label}</span>
                        <span className="font-medium text-[#18181b]">
                          {bar.val}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#eceef2]">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${bar.val}%`,
                            backgroundColor: bar.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Detailed Cross-Platform Comparison Table */}
      <section
        id="course-best-fit-matrix"
        className="atlas-card scroll-mt-20 overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-[#eceef2] px-5 py-4">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#5f5f68]">
              <Table2 className="h-3.5 w-3.5" strokeWidth={1.7} />
              SIDE-BY-SIDE SPECIFICATION
            </div>
            <h3 className="mt-0.5 text-[16px] font-semibold tracking-[-0.02em] text-[#18181b]">
              Detailed Cross-Platform Course Comparison
            </h3>
          </div>
          <span className="font-mono text-[11px] text-[#71717a]">
            {filteredSorted.length} courses shown
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] border-collapse text-left text-[12.5px]">
            <thead>
              <tr className="border-b border-[#eceef2] bg-[#f8f9fa] font-mono text-[10px] uppercase tracking-wider text-[#71717a]">
                <th className="px-4 py-3 font-medium">Course &amp; Instructor</th>
                <th className="px-4 py-3 font-medium">Platform</th>
                <th className="px-4 py-3 font-medium">Teaching Style</th>
                <th className="px-4 py-3 font-medium">Hands-On Labs</th>
                <th className="px-4 py-3 font-medium">Duration &amp; Cost</th>
                <th className="px-4 py-3 font-medium">Best Purpose Fit</th>
                <th className="px-4 py-3 font-medium text-right">Match</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0f0f3]">
              {filteredSorted.map(({ course, compositeScore }) => (
                <tr key={course.id} className="transition hover:bg-[#fafbff]">
                  <td className="max-w-[230px] px-4 py-3.5 align-top">
                    <a
                      href={course.url}
                      target="_blank"
                      rel="noreferrer"
                      className="group inline-flex items-start gap-1 font-semibold text-[#18181b] hover:text-[#104bff]"
                    >
                      <span>{course.title}</span>
                      <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-50 group-hover:opacity-100" />
                    </a>
                    <div className="mt-0.5 text-[11.5px] text-[#71717a]">
                      {course.instructor}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 align-top">
                    <span
                      className={cn(
                        "inline-block rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-medium",
                        getPlatformPillClass(course.platform)
                      )}
                    >
                      {course.platformBadge}
                    </span>
                  </td>
                  <td className="max-w-[170px] px-4 py-3.5 align-top text-[#3f3f46]">
                    {course.style}
                  </td>
                  <td className="max-w-[200px] px-4 py-3.5 align-top text-[#52525b]">
                    {course.handsOnLabel}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 align-top">
                    <div className="font-mono text-[11.5px] text-[#18181b]">
                      {course.duration}
                    </div>
                    <div className="font-mono text-[11px] text-[#71717a]">
                      {course.cost}
                    </div>
                  </td>
                  <td className="max-w-[160px] px-4 py-3.5 align-top text-[#3f3f46]">
                    {course.bestFor}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 align-top text-right font-mono text-[13px] font-semibold text-[#104bff]">
                    {compositeScore}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Topic-by-Topic Coverage Heatmap Matrix */}
      <section
        id="course-best-fit-matrix"
        className="atlas-card scroll-mt-20 overflow-hidden"
      >
        <div className="flex flex-col justify-between gap-3 border-b border-[#eceef2] px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#5f5f68]">
              <Grid3x3 className="h-3.5 w-3.5" strokeWidth={1.7} />
              SYLLABUS GRANULARITY MATRIX
            </div>
            <h3 className="mt-0.5 text-[16px] font-semibold tracking-[-0.02em] text-[#18181b]">
              Topic-by-Topic Coverage Heatmap Across Courses
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
            <span className="rounded bg-[#104bff]/[0.12] px-2 py-0.5 font-semibold text-[#104bff]">
              Deep
            </span>
            <span className="rounded bg-[#1f9e68]/[0.12] px-2 py-0.5 font-medium text-[#16794a]">
              Core
            </span>
            <span className="rounded bg-[#d97706]/[0.12] px-2 py-0.5 font-medium text-[#b45309]">
              Brief
            </span>
            <span className="rounded bg-[#f4f4f6] px-2 py-0.5 text-[#71717a]">
              — Not Covered
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse text-left text-[12.5px]">
            <thead>
              <tr className="border-b border-[#eceef2] bg-[#f8f9fa] font-mono text-[10px] uppercase tracking-wider text-[#71717a]">
                <th className="px-4 py-3 font-medium">Syllabus Topic</th>
                {blueprint.courses.map((c) => (
                  <th key={c.id} className="px-3 py-3 text-center font-medium">
                    <div className="text-[#18181b]">{c.shortTitle}</div>
                    <div className="mt-0.5 text-[9.5px] font-normal text-[#71717a]">
                      {c.platform}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0f0f3]">
              {blueprint.heatmapTopics.map((row) => (
                <tr key={row.topic} className="hover:bg-[#fafafa]">
                  <td className="px-4 py-3 font-medium text-[#18181b]">
                    {row.topic}
                  </td>
                  {blueprint.courses.map((c) => (
                    <td key={c.id} className="px-3 py-3 text-center">
                      <HeatCell level={row.coverage[c.courseKey] ?? "none"} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
