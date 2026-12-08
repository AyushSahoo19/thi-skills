import { getMasterArchitectureForSkill } from "@/lib/domain-taxonomy";
import {
  getCoursesCoveringConcept,
  rankCoursesForPurpose,
} from "@/lib/recommendation-engine";
import {
  LEARNING_PURPOSES,
  type CoverageLevel,
  type LearningPurposeId,
  type ResourceCategory,
  type SkillBlueprintDTO,
} from "@/lib/types";

export type ExplainerNodeKind =
  | "layer"
  | "phase"
  | "topic"
  | "course"
  | "category"
  | "resource";

export interface ExplainerLayerNode {
  id: string;
  kind: "layer";
  roman: string;
  label: string;
  layerRange: string;
  primaryLayerNum: number;
  summary: string;
  layerTitles: string[];
  linkedPhaseKeys: string[];
}

export interface ExplainerPhaseNode {
  id: string;
  kind: "phase";
  phaseKey: string;
  orderNum: number;
  title: string;
  shortTitle: string;
  duration: string;
  moduleCount: number;
  completedCount: number;
  prerequisiteFrom: string;
  whyNotSkip: string;
  pairedCourseTitle: string;
  pairedBookTitle: string;
}

export interface ExplainerTopicNode {
  id: string;
  kind: "topic";
  label: string;
  phaseKey: string;
  phaseNum: number;
  isPrerequisite: boolean;
  detail: string;
  heatmapRowIdx: number | null;
}

export interface ExplainerCourseNode {
  id: string;
  kind: "course";
  courseKey: string;
  title: string;
  shortTitle: string;
  instructor: string;
  platform: string;
  platformBadge: string;
  cost: string;
  duration: string;
  style: string;
  url: string;
  bestFor: string;
  dynamicScore: number; // Live score influenced by category + handsOn/theory slider
  normalizedShare: number; // Softmax-like probability share (%) for Transformer-style probability bars
  isWinner: boolean;
  metrics: {
    coverage: number;
    depth: number;
    handsOn: number;
    visual: number;
  };
  verdictSummary: string;
}

export interface ExplainerCategoryNode {
  id: string;
  kind: "category";
  purposeId: LearningPurposeId;
  label: string;
  shortTag: string;
  description: string;
  topCourseKey: string;
  topCourseTitle: string;
  topScore: number;
}

export interface ExplainerResourceNode {
  id: string;
  resourceId: string;
  kind: "resource";
  category: ResourceCategory;
  title: string;
  provider: string;
  cost: string;
  phaseLabel: string;
  linkedPhaseKey: string;
  purposeFit: string;
  desc: string;
  url: string;
}

export interface ExplainerEdge {
  id: string;
  from: string;
  to: string;
  stage:
    | "layer-phase"
    | "phase-topic"
    | "topic-course"
    | "course-category"
    | "category-resource"
    | "course-resource";
  strength: number; // 0.35 .. 1.0 (controls ribbon thickness & intensity)
  coverageLevel?: CoverageLevel;
}

export interface ExplainerGraphModel {
  layers: ExplainerLayerNode[];
  phases: ExplainerPhaseNode[];
  topics: ExplainerTopicNode[];
  courses: ExplainerCourseNode[];
  categories: ExplainerCategoryNode[];
  resources: ExplainerResourceNode[];
  edges: ExplainerEdge[];
  matrix: Array<{
    topicId: string;
    topicLabel: string;
    cells: Array<{
      courseId: string;
      courseKey: string;
      courseTitle: string;
      level: CoverageLevel;
      weight: number;
    }>;
  }>;
  // Direct adjacency for fast upstream/downstream path highlighting
  outgoing: Record<string, string[]>;
  incoming: Record<string, string[]>;
}

const CATEGORY_DISPLAY: Record<
  LearningPurposeId,
  { label: string; shortTag: string }
> = {
  career: { label: "Career & Job-Ready", shortTag: "Career" },
  builder: { label: "Technical Builder", shortTag: "Technical" },
  academic: { label: "First-Principles Mastery", shortTag: "Mastery" },
  "mental-map": { label: "Mental Map & Visual", shortTag: "Mental Map" },
  rapid: { label: "30-Day Rapid Track", shortTag: "Rapid" },
};

const LEVEL_WEIGHT: Record<CoverageLevel, number> = {
  deep: 1.0,
  core: 0.72,
  brief: 0.42,
  none: 0,
};

function shortPhaseLabel(title: string): string {
  const trimmed = title.replace(/&/g, "&").trim();
  return trimmed.length > 26 ? `${trimmed.slice(0, 25)}…` : trimmed;
}

function matchResourceToPhaseKey(
  phaseLabel: string,
  phases: SkillBlueprintDTO["phases"]
): string {
  const lower = phaseLabel.toLowerCase();
  for (let i = 0; i < phases.length; i++) {
    const num = i + 1;
    if (
      lower.includes(`0${num}`) ||
      lower.includes(`phase ${num}`) ||
      lower.includes(`stage ${num}`)
    ) {
      return phases[i].phaseKey;
    }
  }
  return phases[0]?.phaseKey ?? "phase-1";
}

/**
 * Builds the complete 6-stage relational flow graph for the Transformer-style Explainer tab:
 * Layers -> Phases -> Topics -> Courses (& Dot Matrix) -> Best Picks & Categories -> Books & Resources
 */
export function buildExplainerGraph(
  blueprint: SkillBlueprintDTO,
  options: {
    activeCategory: LearningPurposeId | "all";
    handsOnBias: number; // 0 (Pure Theory/Depth) .. 100 (Pure Hands-On/Visual)
  }
): ExplainerGraphModel {
  const arch = getMasterArchitectureForSkill(blueprint);

  // 1. LAYERS (ordered Tier I -> V top-to-bottom or V -> I; bottom-up tiers reversed to I..V so progression reads cleanly alongside Phase 01..0N!)
  const orderedTiers = [...arch.tiers].reverse();
  const layers: ExplainerLayerNode[] = orderedTiers.map((tier) => {
    const nums = tier.layers.map((l) => l.num).sort((a, b) => a - b);
    const range =
      nums.length > 1
        ? `L${nums[0]}–L${nums[nums.length - 1]}`
        : `L${nums[0] ?? 1}`;
    const linkedPhaseKeys = Array.from(
      new Set(tier.layers.map((l) => l.phaseKey))
    );
    return {
      id: `layer-${tier.id}`,
      kind: "layer",
      roman: tier.roman,
      label: tier.label,
      layerRange: range,
      primaryLayerNum: nums[0] ?? 1,
      summary: tier.layers.map((l) => l.title).join(" · "),
      layerTitles: tier.layers.map((l) => l.title),
      linkedPhaseKeys,
    };
  });

  // 2. PHASES
  const phases: ExplainerPhaseNode[] = blueprint.phases.map((p, idx) => ({
    id: `phase-${p.phaseKey}`,
    kind: "phase",
    phaseKey: p.phaseKey,
    orderNum: idx + 1,
    title: p.title,
    shortTitle: shortPhaseLabel(p.title),
    duration: p.duration,
    moduleCount: p.modules.length,
    completedCount: p.modules.filter((m) => m.completed).length,
    prerequisiteFrom: p.prerequisiteFrom,
    whyNotSkip: p.whyNotSkip,
    pairedCourseTitle: p.pairedResources.course.title,
    pairedBookTitle: p.pairedResources.book.title,
  }));

  // 3. TOPICS (grounded directly in heatmapTopics + mapped to exact phases so the Topic x Course matrix is 100% authentic!)
  const topics: ExplainerTopicNode[] = blueprint.heatmapTopics
    .slice(0, 10)
    .map((row, idx) => {
      // Find best-matching phase for this topic by keyword overlap
      const rowLower = row.topic.toLowerCase();
      let bestPhaseIdx = Math.min(
        Math.floor((idx / Math.max(1, blueprint.heatmapTopics.length)) * blueprint.phases.length),
        blueprint.phases.length - 1
      );
      let bestOverlap = 0;

      blueprint.phases.forEach((ph, pIdx) => {
        const corpus = `${ph.title} ${ph.modules.map((m) => `${m.title} ${m.concepts}`).join(" ")}`.toLowerCase();
        const words = rowLower
          .replace(/[^a-z0-9\s]/g, " ")
          .split(/\s+/)
          .filter((w) => w.length >= 4);
        const hits = words.filter((w) => corpus.includes(w)).length;
        if (hits > bestOverlap) {
          bestOverlap = hits;
          bestPhaseIdx = pIdx;
        }
      });

      const matchedPhase = blueprint.phases[bestPhaseIdx] ?? blueprint.phases[0];
      const matchedModule =
        matchedPhase?.modules[idx % Math.max(1, matchedPhase.modules.length)];

      return {
        id: `topic-${idx}`,
        kind: "topic",
        label: row.topic,
        phaseKey: matchedPhase?.phaseKey ?? "phase-1",
        phaseNum: bestPhaseIdx + 1,
        isPrerequisite: bestPhaseIdx < 2,
        detail:
          matchedModule?.concepts ||
          `Core syllabus topic anchored in Phase 0${bestPhaseIdx + 1}: ${matchedPhase?.title ?? blueprint.title}.`,
        heatmapRowIdx: idx,
      };
    });

  // 4. COURSES (dynamically scored by activeCategory + handsOnBias slider with softmax probability share!)
  const effectivePurpose: LearningPurposeId =
    options.activeCategory === "all"
      ? blueprint.selectedPurpose
      : options.activeCategory;
  const rankedBase = rankCoursesForPurpose(
    blueprint.courses,
    effectivePurpose,
    blueprint.heatmapTopics
  );

  // Apply interactive Depth/Theory (0) <-> Hands-On/Visual (100) slider delta
  const sliderRatio = (options.handsOnBias - 50) / 50; // -1 .. +1
  const rawScored = rankedBase.map((item) => {
    const theoryTilt =
      (item.course.metrics.depth * 0.65 + item.course.metrics.coverage * 0.35);
    const handsOnTilt =
      (item.course.metrics.handsOn * 0.65 + item.course.metrics.visual * 0.35);
    const sliderAdjustment =
      sliderRatio >= 0
        ? (handsOnTilt - 80) * 0.25 * sliderRatio
        : (theoryTilt - 80) * 0.25 * Math.abs(sliderRatio);
    const dynamicScore = Math.max(
      40,
      Math.min(99, Math.round(item.compositeScore + sliderAdjustment))
    );
    return { item, dynamicScore };
  });

  rawScored.sort((a, b) => b.dynamicScore - a.dynamicScore);

  // Softmax-style probability normalization (like Transformer Explainer's Probabilities column!)
  const temp = 6.5;
  const maxS = rawScored[0]?.dynamicScore ?? 90;
  const expVals = rawScored.map((r) => Math.exp((r.dynamicScore - maxS) / temp));
  const sumExp = expVals.reduce((acc, v) => acc + v, 0) || 1;

  const courses: ExplainerCourseNode[] = rawScored.map((entry, idx) => ({
    id: `course-${entry.item.course.courseKey}`,
    kind: "course",
    courseKey: entry.item.course.courseKey,
    title: entry.item.course.title,
    shortTitle: entry.item.course.shortTitle,
    instructor: entry.item.course.instructor,
    platform: entry.item.course.platform,
    platformBadge: entry.item.course.platformBadge,
    cost: entry.item.course.cost,
    duration: entry.item.course.duration,
    style: entry.item.course.style,
    url: entry.item.course.url,
    bestFor: entry.item.course.bestFor,
    dynamicScore: entry.dynamicScore,
    normalizedShare: Math.round((expVals[idx] / sumExp) * 1000) / 10,
    isWinner: idx === 0,
    metrics: entry.item.course.metrics,
    verdictSummary: entry.item.course.verdict.coverage,
  }));

  // 5. CATEGORIES (Career, Technical, Mastery, Mental Map, 30-Day Rapid)
  const categoryOrder: LearningPurposeId[] = [
    "career",
    "builder",
    "academic",
    "mental-map",
    "rapid",
  ];
  const categories: ExplainerCategoryNode[] = categoryOrder.map((pid) => {
    const pMeta = LEARNING_PURPOSES.find((p) => p.id === pid)!;
    const topForCat = rankCoursesForPurpose(
      blueprint.courses,
      pid,
      blueprint.heatmapTopics
    )[0];
    return {
      id: `cat-${pid}`,
      kind: "category",
      purposeId: pid,
      label: CATEGORY_DISPLAY[pid].label,
      shortTag: CATEGORY_DISPLAY[pid].shortTag,
      description: pMeta.description,
      topCourseKey: topForCat?.course.courseKey ?? courses[0]?.courseKey ?? "",
      topCourseTitle:
        topForCat?.course.shortTitle ?? courses[0]?.shortTitle ?? "",
      topScore: topForCat?.compositeScore ?? 90,
    };
  });

  // 6. SEGREGATED BOOKS & RESOURCES (top curated slice across Book, Visual, Article, Project)
  const pickedResources: SkillBlueprintDTO["resources"] = [];
  const quotas: Array<{ cat: ResourceCategory; max: number }> = [
    { cat: "book", max: 4 },
    { cat: "visual", max: 3 },
    { cat: "article", max: 2 },
    { cat: "project", max: 2 },
  ];
  quotas.forEach(({ cat, max }) => {
    pickedResources.push(
      ...blueprint.resources.filter((r) => r.category === cat).slice(0, max)
    );
  });

  const resources: ExplainerResourceNode[] = pickedResources.map((r) => ({
    id: `res-${r.id}`,
    resourceId: r.id,
    kind: "resource",
    category: r.category,
    title: r.title,
    provider: r.provider,
    cost: r.cost,
    phaseLabel: r.phase,
    linkedPhaseKey: matchResourceToPhaseKey(r.phase, blueprint.phases),
    purposeFit: r.purposeFit,
    desc: r.desc,
    url: r.url,
  }));

  // ========================================================================
  // BUILD ALL RELATIONAL EDGES ACROSS THE 6 COLUMNS
  // ========================================================================
  const edges: ExplainerEdge[] = [];
  const edgeSet = new Set<string>();
  const addEdge = (
    from: string,
    to: string,
    stage: ExplainerEdge["stage"],
    strength: number,
    coverageLevel?: CoverageLevel
  ) => {
    const key = `${from}=>${to}`;
    if (edgeSet.has(key)) return;
    edgeSet.add(key);
    edges.push({ id: key, from, to, stage, strength, coverageLevel });
  };

  // Stage 1 -> 2: Layers -> Phases
  layers.forEach((layer) => {
    layer.linkedPhaseKeys.forEach((pk) => {
      const target = phases.find((p) => p.phaseKey === pk);
      if (target) {
        addEdge(layer.id, target.id, "layer-phase", 0.85);
      }
    });
  });

  // Ensure every phase has at least one incoming layer
  phases.forEach((ph, idx) => {
    const hasIn = edges.some((e) => e.to === ph.id);
    if (!hasIn && layers.length > 0) {
      const fallbackLayer =
        layers[
          Math.min(
            layers.length - 1,
            Math.floor((idx / Math.max(1, phases.length)) * layers.length)
          )
        ];
      addEdge(fallbackLayer.id, ph.id, "layer-phase", 0.7);
    }
  });

  // Stage 2 -> 3: Phases -> Topics
  topics.forEach((topic) => {
    const phId = `phase-${topic.phaseKey}`;
    if (phases.some((p) => p.id === phId)) {
      addEdge(phId, topic.id, "phase-topic", 0.8);
    }
  });

  // Stage 3 -> 4: Topics -> Courses (from heatmapTopics coverage + fallback matcher)
  const matrix: ExplainerGraphModel["matrix"] = topics.map((topic) => {
    const row =
      topic.heatmapRowIdx !== null
        ? blueprint.heatmapTopics[topic.heatmapRowIdx]
        : null;

    const cells = courses.map((course) => {
      let level: CoverageLevel = row?.coverage[course.courseKey] ?? "none";
      if (!row) {
        const covered = getCoursesCoveringConcept(
          blueprint,
          topic.label,
          topic.phaseKey
        ).find((t) => t.courseKey === course.courseKey);
        level = covered?.level ?? "none";
      }
      const weight = LEVEL_WEIGHT[level];
      if (weight > 0) {
        addEdge(topic.id, course.id, "topic-course", weight, level);
      }
      return {
        courseId: course.id,
        courseKey: course.courseKey,
        courseTitle: course.shortTitle,
        level,
        weight,
      };
    });

    return {
      topicId: topic.id,
      topicLabel: topic.label,
      cells,
    };
  });

  // Stage 4 -> 5: Courses -> Categories (top 2 categories per course + every category's winner!)
  courses.forEach((course) => {
    const origCourse = blueprint.courses.find(
      (c) => c.courseKey === course.courseKey
    );
    if (!origCourse) return;
    const catScores = categories
      .map((cat) => ({
        cat,
        score: origCourse.purposeFit[cat.purposeId] ?? 75,
      }))
      .sort((a, b) => b.score - a.score);

    catScores.slice(0, 2).forEach(({ cat, score }) => {
      addEdge(
        course.id,
        cat.id,
        "course-category",
        score >= 92 ? 1.0 : score >= 85 ? 0.72 : 0.45
      );
    });
  });
  categories.forEach((cat) => {
    const winCourseId = `course-${cat.topCourseKey}`;
    if (courses.some((c) => c.id === winCourseId)) {
      addEdge(winCourseId, cat.id, "course-category", 1.0);
    }
  });

  // Stage 5 -> 6: Categories -> Books & Resources (matching purposeFit / category alignment)
  resources.forEach((res) => {
    const fitLower = res.purposeFit.toLowerCase();
    let matchedAny = false;
    categories.forEach((cat) => {
      const catMatches =
        (cat.purposeId === "career" && /career|job|prod/.test(fitLower)) ||
        (cat.purposeId === "builder" &&
          /builder|hands|code|project/.test(fitLower)) ||
        (cat.purposeId === "academic" &&
          /first|academic|math|theory|canonical/.test(fitLower)) ||
        (cat.purposeId === "mental-map" &&
          /mental|visual|map|intuition/.test(fitLower)) ||
        (cat.purposeId === "rapid" && /rapid|30|literacy|fast/.test(fitLower));

      if (catMatches) {
        addEdge(cat.id, res.id, "category-resource", 0.85);
        matchedAny = true;
      }
    });
    if (!matchedAny && categories[0]) {
      const fallbackCat =
        res.category === "book"
          ? categories.find((c) => c.purposeId === "academic") ?? categories[0]
          : res.category === "visual"
            ? categories.find((c) => c.purposeId === "mental-map") ??
              categories[0]
            : res.category === "project"
              ? categories.find((c) => c.purposeId === "builder") ??
                categories[0]
              : categories[0];
      addEdge(fallbackCat.id, res.id, "category-resource", 0.65);
    }
  });

  // Build adjacency maps for instant bidirectional tracing
  const outgoing: Record<string, string[]> = {};
  const incoming: Record<string, string[]> = {};
  edges.forEach((e) => {
    if (!outgoing[e.from]) outgoing[e.from] = [];
    outgoing[e.from].push(e.to);
    if (!incoming[e.to]) incoming[e.to] = [];
    incoming[e.to].push(e.from);
  });

  return {
    layers,
    phases,
    topics,
    courses,
    categories,
    resources,
    edges,
    matrix,
    outgoing,
    incoming,
  };
}

/**
 * Computes the complete upstream + downstream connected node & edge set
 * starting from ANY focused node across all 6 stages.
 */
export function traceConnectedSubgraph(
  graph: ExplainerGraphModel,
  focusNodeId: string
): { activeNodes: Set<string>; activeEdges: Set<string> } {
  const activeNodes = new Set<string>([focusNodeId]);
  const activeEdges = new Set<string>();

  // Forward BFS (downstream)
  const fwdQueue = [focusNodeId];
  const fwdVisited = new Set<string>([focusNodeId]);
  while (fwdQueue.length > 0) {
    const curr = fwdQueue.shift()!;
    const nexts = graph.outgoing[curr] ?? [];
    for (const nxt of nexts) {
      activeEdges.add(`${curr}=>${nxt}`);
      activeNodes.add(nxt);
      if (!fwdVisited.has(nxt)) {
        fwdVisited.add(nxt);
        fwdQueue.push(nxt);
      }
    }
  }

  // Backward BFS (upstream)
  const bwdQueue = [focusNodeId];
  const bwdVisited = new Set<string>([focusNodeId]);
  while (bwdQueue.length > 0) {
    const curr = bwdQueue.shift()!;
    const prevs = graph.incoming[curr] ?? [];
    for (const prev of prevs) {
      activeEdges.add(`${prev}=>${curr}`);
      activeNodes.add(prev);
      if (!bwdVisited.has(prev)) {
        bwdVisited.add(prev);
        bwdQueue.push(prev);
      }
    }
  }

  return { activeNodes, activeEdges };
}
