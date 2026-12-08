import {
  LEARNING_PURPOSES,
  type CourseOptionDTO,
  type CoverageLevel,
  type HeatmapTopicRow,
  type LearningPurposeId,
  type SkillBlueprintDTO,
  type SkillPhaseDTO,
} from "@/lib/types";

export interface RankedCourseResult {
  course: CourseOptionDTO;
  compositeScore: number;
  purposeDirectScore: number;
  weightedMetricScore: number;
  deepTopicCount: number;
  coreTopicCount: number;
  gapTopics: string[];
}

export interface CourseCoverageTag {
  courseKey: string;
  shortTitle: string;
  platform: string;
  level: Exclude<CoverageLevel, "none">;
  url: string;
}

export interface CourseFullSyllabusBreakdown {
  course: CourseOptionDTO;
  deepTopics: Array<{ topic: string; level: "deep" }>;
  coreTopics: Array<{ topic: string; level: "core" }>;
  briefTopics: Array<{ topic: string; level: "brief" }>;
  uncoveredTopics: Array<{
    topic: string;
    bestPatchCourse: { shortTitle: string; platform: string; url: string } | null;
  }>;
  coveredPhases: Array<{
    phaseIndex: number;
    phaseKey: string;
    phaseTitle: string;
    duration: string;
    coverageStrength: "Primary Match" | "Strong Overlap" | "Partial";
    modules: Array<{ code: string; title: string; concepts: string }>;
  }>;
}

export function getPurposeMeta(purposeId: LearningPurposeId) {
  return (
    LEARNING_PURPOSES.find((p) => p.id === purposeId) ?? LEARNING_PURPOSES[0]
  );
}

/**
 * Deterministic, transparent Course Recommendation Engine:
 * Combines explicit Purpose Fit (65%) + Purpose-Weighted 4-Dimension Rubric (35%)
 * across Syllabus Coverage, Technical Depth, Hands-On Practice, and Visual Intuition.
 */
export function rankCoursesForPurpose(
  courses: CourseOptionDTO[],
  purposeId: LearningPurposeId,
  heatmapTopics: HeatmapTopicRow[] = []
): RankedCourseResult[] {
  const purpose = getPurposeMeta(purposeId);
  const { coverage, depth, handsOn, visual } = purpose.weights;

  const ranked = courses.map((course) => {
    const purposeDirectScore = course.purposeFit[purposeId] ?? 80;
    const weightedMetricScore = Math.round(
      course.metrics.coverage * coverage +
        course.metrics.depth * depth +
        course.metrics.handsOn * handsOn +
        course.metrics.visual * visual
    );

    const compositeScore = Math.round(
      purposeDirectScore * 0.65 + weightedMetricScore * 0.35
    );

    let deepTopicCount = 0;
    let coreTopicCount = 0;
    const gapTopics: string[] = [];

    for (const row of heatmapTopics) {
      const level = row.coverage[course.courseKey] ?? "none";
      if (level === "deep") deepTopicCount += 1;
      else if (level === "core") coreTopicCount += 1;
      else if (level === "none") gapTopics.push(row.topic);
    }

    return {
      course,
      compositeScore,
      purposeDirectScore,
      weightedMetricScore,
      deepTopicCount,
      coreTopicCount,
      gapTopics,
    };
  });

  return ranked.sort((a, b) => {
    if (b.compositeScore !== a.compositeScore) {
      return b.compositeScore - a.compositeScore;
    }
    return b.course.metrics.coverage - a.course.metrics.coverage;
  });
}

export function computeBlueprintProgress(blueprint: SkillBlueprintDTO) {
  let totalModules = 0;
  let completedModules = 0;
  let completedPhases = 0;

  const phaseProgress: Record<
    string,
    { done: number; total: number; pct: number; isComplete: boolean }
  > = {};

  for (const phase of blueprint.phases) {
    const total = phase.modules.length;
    const done = phase.modules.filter((m) => m.completed).length;
    const isComplete = total > 0 && done === total;
    totalModules += total;
    completedModules += done;
    if (isComplete) completedPhases += 1;

    phaseProgress[phase.id] = {
      done,
      total,
      pct: total === 0 ? 0 : Math.round((done / total) * 100),
      isComplete,
    };
  }

  return {
    totalPhases: blueprint.phases.length,
    completedPhases,
    totalModules,
    completedModules,
    overallPct:
      totalModules === 0
        ? 0
        : Math.round((completedModules / totalModules) * 100),
    phaseProgress,
  };
}

function tokenizeKeywords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

const STOP_WORDS = new Set([
  "and",
  "the",
  "for",
  "with",
  "from",
  "into",
  "core",
  "using",
  "basics",
  "models",
  "model",
  "systems",
  "system",
  "learning",
  "theory",
  "modern",
  "intro",
]);

const LEVEL_RANK: Record<CoverageLevel, number> = {
  deep: 3,
  core: 2,
  brief: 1,
  none: 0,
};

/**
 * Resolves WHICH courses cover a specific concept/domain inside Domain Explorer
 * by matching against the skill's heatmapTopics, phase paired courses, and course verdicts.
 */
export function getCoursesCoveringConcept(
  blueprint: SkillBlueprintDTO,
  conceptText: string,
  phaseKey: string
): CourseCoverageTag[] {
  const tokens = tokenizeKeywords(conceptText);
  const phase = blueprint.phases.find((p) => p.phaseKey === phaseKey);
  const phaseCourseTitle = (phase?.pairedResources.course.title ?? "").toLowerCase();

  const bestLevelByCourse = new Map<string, Exclude<CoverageLevel, "none">>();

  // 1. Match against heatmap topics with keyword overlap
  let bestRow: HeatmapTopicRow | null = null;
  let bestRowScore = 0;

  for (const row of blueprint.heatmapTopics) {
    const rowTokens = tokenizeKeywords(row.topic);
    let overlap = 0;
    for (const t of tokens) {
      if (rowTokens.some((rt) => rt.includes(t) || t.includes(rt))) {
        overlap += 1;
      }
    }
    if (overlap > bestRowScore) {
      bestRowScore = overlap;
      bestRow = row;
    }
  }

  if (bestRow && bestRowScore > 0) {
    for (const c of blueprint.courses) {
      const lvl = bestRow.coverage[c.courseKey] ?? "none";
      if (lvl !== "none") {
        bestLevelByCourse.set(c.courseKey, lvl);
      }
    }
  }

  // 2. Match against phase's paired course & course verdict text
  for (const c of blueprint.courses) {
    const cTitleLower = c.title.toLowerCase();
    const cShortLower = c.shortTitle.toLowerCase();
    const isPhasePaired =
      phaseCourseTitle.length > 3 &&
      (phaseCourseTitle.includes(cShortLower.split(" ")[0]) ||
        cTitleLower.includes(phaseCourseTitle.slice(0, 12)) ||
        phaseCourseTitle.includes(cTitleLower.slice(0, 12)));

    if (isPhasePaired) {
      const current = bestLevelByCourse.get(c.courseKey);
      if (!current || LEVEL_RANK[current] < LEVEL_RANK.deep) {
        bestLevelByCourse.set(c.courseKey, "deep");
      }
      continue;
    }

    const haystack = `${c.title} ${c.verdict.coverage} ${c.handsOnLabel}`.toLowerCase();
    const hits = tokens.filter((t) => haystack.includes(t)).length;
    if (hits >= 1 && !bestLevelByCourse.has(c.courseKey)) {
      bestLevelByCourse.set(c.courseKey, hits >= 2 ? "core" : "brief");
    }
  }

  // 3. Fallback: ensure at least the top-coverage courses for the blueprint appear cleanly
  if (bestLevelByCourse.size === 0 && blueprint.courses.length > 0) {
    const sorted = [...blueprint.courses].sort(
      (a, b) => b.metrics.coverage - a.metrics.coverage
    );
    sorted.slice(0, 2).forEach((c, idx) => {
      bestLevelByCourse.set(c.courseKey, idx === 0 ? "core" : "brief");
    });
  }

  return blueprint.courses
    .filter((c) => bestLevelByCourse.has(c.courseKey))
    .map((c) => ({
      courseKey: c.courseKey,
      shortTitle: c.shortTitle,
      platform: c.platform,
      level: bestLevelByCourse.get(c.courseKey)!,
      url: c.url,
    }))
    .sort((a, b) => LEVEL_RANK[b.level] - LEVEL_RANK[a.level])
    .slice(0, 3);
}

/**
 * Builds the complete syllabus breakdown covered by a given CourseOption:
 * - Exact heatmap topics grouped by Deep / Core / Brief / Uncovered (with best patch course)
 * - Exact matched SkillPhases and their modules covered by this course
 */
export function buildCourseFullSyllabus(
  blueprint: SkillBlueprintDTO,
  course: CourseOptionDTO
): CourseFullSyllabusBreakdown {
  const deepTopics: Array<{ topic: string; level: "deep" }> = [];
  const coreTopics: Array<{ topic: string; level: "core" }> = [];
  const briefTopics: Array<{ topic: string; level: "brief" }> = [];
  const uncoveredTopics: Array<{
    topic: string;
    bestPatchCourse: { shortTitle: string; platform: string; url: string } | null;
  }> = [];

  for (const row of blueprint.heatmapTopics) {
    const lvl = row.coverage[course.courseKey] ?? "none";
    if (lvl === "deep") {
      deepTopics.push({ topic: row.topic, level: "deep" });
    } else if (lvl === "core") {
      coreTopics.push({ topic: row.topic, level: "core" });
    } else if (lvl === "brief") {
      briefTopics.push({ topic: row.topic, level: "brief" });
    } else {
      // Find the best alternative course that covers this missing topic
      const patch = blueprint.courses
        .filter((other) => other.courseKey !== course.courseKey)
        .map((other) => ({
          other,
          rank: LEVEL_RANK[row.coverage[other.courseKey] ?? "none"],
        }))
        .filter((x) => x.rank > 0)
        .sort((a, b) => b.rank - a.rank)[0];

      uncoveredTopics.push({
        topic: row.topic,
        bestPatchCourse: patch
          ? {
              shortTitle: patch.other.shortTitle,
              platform: patch.other.platform,
              url: patch.other.url,
            }
          : null,
      });
    }
  }

  // Determine which phases and modules this course covers
  const courseCorpus =
    `${course.title} ${course.shortTitle} ${course.verdict.coverage} ${course.verdict.depth} ${course.handsOnLabel} ${deepTopics.map((d) => d.topic).join(" ")} ${coreTopics.map((c) => c.topic).join(" ")}`.toLowerCase();
  const courseTokens = new Set(tokenizeKeywords(courseCorpus));

  const coveredPhases: CourseFullSyllabusBreakdown["coveredPhases"] = [];

  blueprint.phases.forEach((phase: SkillPhaseDTO, idx: number) => {
    const pairedLower = phase.pairedResources.course.title.toLowerCase();
    const isDirectPaired =
      pairedLower.includes(course.shortTitle.toLowerCase().split(" ")[0]) ||
      course.title.toLowerCase().includes(pairedLower.slice(0, 12)) ||
      pairedLower.includes(course.title.toLowerCase().slice(0, 12));

    const phaseText = `${phase.title} ${phase.modules.map((m) => `${m.title} ${m.concepts}`).join(" ")}`;
    const phaseTokens = tokenizeKeywords(phaseText);
    let overlapCount = 0;
    for (const pt of phaseTokens) {
      if (courseTokens.has(pt)) overlapCount += 1;
    }

    if (isDirectPaired || overlapCount >= 3) {
      coveredPhases.push({
        phaseIndex: idx + 1,
        phaseKey: phase.phaseKey,
        phaseTitle: phase.title,
        duration: phase.duration,
        coverageStrength: isDirectPaired
          ? "Primary Match"
          : overlapCount >= 6
            ? "Strong Overlap"
            : "Partial",
        modules: phase.modules.map((m) => ({
          code: m.code,
          title: m.title,
          concepts: m.concepts,
        })),
      });
    }
  });

  // Always guarantee at least 2 phases shown if text overlap was sparse
  if (coveredPhases.length === 0) {
    blueprint.phases.slice(0, 3).forEach((phase, idx) => {
      coveredPhases.push({
        phaseIndex: idx + 1,
        phaseKey: phase.phaseKey,
        phaseTitle: phase.title,
        duration: phase.duration,
        coverageStrength: idx === 0 ? "Primary Match" : "Strong Overlap",
        modules: phase.modules.map((m) => ({
          code: m.code,
          title: m.title,
          concepts: m.concepts,
        })),
      });
    });
  }

  return {
    course,
    deepTopics,
    coreTopics,
    briefTopics,
    uncoveredTopics,
    coveredPhases,
  };
}
