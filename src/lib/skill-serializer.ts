import { prisma } from "@/lib/db";
import { safeJsonParse, slugify } from "@/lib/utils";
import type {
  AccentTone,
  ChatActionPayload,
  ChatMessageDTO,
  CourseOptionDTO,
  CourseVerdict,
  DecisionMatrixRow,
  GuardrailProtocol,
  HeatmapTopicRow,
  KnowledgeMapData,
  LearningPurposeId,
  LearningResourceDTO,
  PairedResourceRef,
  ProgressionFlowData,
  PurposeTriad,
  ResourceCategory,
  RoutineSlice,
  ScheduleBlock,
  SkillBlueprintDTO,
  SkillPhaseDTO,
  SkillSummaryDTO,
} from "@/lib/types";

export const DEFAULT_DAILY_ROUTINE: RoutineSlice[] = [
  {
    id: "lectures",
    label: "Course lectures",
    pct: 33.333,
    color: "cobalt",
    note: "Active watching: pause to predict derivations and code before seeing answers.",
  },
  {
    id: "reading",
    label: "Book reading & core theory",
    pct: 25.0,
    color: "teal",
    note: "Deep reading of canonical chapters to lock in mental models and terminology.",
  },
  {
    id: "visual-lab",
    label: "Visualization & implementation",
    pct: 25.0,
    color: "violet",
    note: "Interactive visualizers, sandboxes, and hands-on coding exercises.",
  },
  {
    id: "synthesis",
    label: "Concept maps & synthesis notes",
    pct: 16.667,
    color: "amber",
    note: "Reconstruct the layer diagram from memory and write trade-off summaries.",
  },
];

export const BLUEPRINT_INCLUDE = {
  phases: {
    orderBy: { orderIndex: "asc" as const },
    include: {
      modules: {
        orderBy: { orderIndex: "asc" as const },
      },
    },
  },
  courses: {
    orderBy: { orderIndex: "asc" as const },
  },
  resources: {
    orderBy: { orderIndex: "asc" as const },
  },
  chatMessages: {
    orderBy: { createdAt: "asc" as const },
  },
};

export interface RawBlueprintInput {
  id?: string;
  slug?: string;
  isCustom?: boolean;
  generationMode?: string;
  experienceLevel?: string;
  selectedPurpose?: LearningPurposeId;
  dailyHours?: number;
  domain: string;
  title: string;
  subtitle: string;
  timeline: string;
  sequencePhilosophy: {
    formula: string;
    rationale: string;
  };
  purposeTriads: Record<LearningPurposeId, PurposeTriad>;
  knowledgeMap: KnowledgeMapData;
  progressionFlow: ProgressionFlowData;
  phases: Array<{
    id: string;
    stageTag: string;
    title: string;
    duration: string;
    color: AccentTone;
    prerequisiteFrom: string;
    whyNotSkip: string;
    syllabusLabel: string;
    pairedResources: {
      course: PairedResourceRef;
      book: PairedResourceRef;
      visual: PairedResourceRef;
    };
    modules: Array<{
      code: string;
      title: string;
      concepts: string;
    }>;
  }>;
  courses: Array<{
    id: string;
    title: string;
    shortTitle: string;
    instructor: string;
    platform: string;
    platformBadge: string;
    url: string;
    style: string;
    handsOnLabel: string;
    duration: string;
    cost: string;
    bestFor: string;
    metrics: {
      coverage: number;
      depth: number;
      handsOn: number;
      visual: number;
    };
    purposeFit: Record<LearningPurposeId, number>;
    verdict: CourseVerdict;
    runnerUpNote: string;
  }>;
  heatmapTopics: HeatmapTopicRow[];
  resources: Array<{
    category: ResourceCategory;
    title: string;
    provider: string;
    cost: string;
    phase: string;
    purposeFit: string;
    color?: AccentTone;
    monogram?: string;
    visualMotif?: string;
    desc: string;
    url: string;
    chaptersSummary?: string[];
  }>;
  decisionMatrix: DecisionMatrixRow[];
  schedule30Days: ScheduleBlock[];
  dailyRoutine?: RoutineSlice[];
  guardrails: GuardrailProtocol[];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function serializeBlueprint(record: any): SkillBlueprintDTO {
  const phases: SkillPhaseDTO[] = (record.phases ?? []).map(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (p: any) => ({
      id: p.id,
      phaseKey: p.phaseKey,
      orderIndex: p.orderIndex,
      stageTag: p.stageTag,
      title: p.title,
      duration: p.duration,
      color: (p.color as AccentTone) || "cobalt",
      prerequisiteFrom: p.prerequisiteFrom,
      whyNotSkip: p.whyNotSkip,
      syllabusLabel: p.syllabusLabel,
      pairedResources: {
        course: safeJsonParse<PairedResourceRef>(p.pairedCourseJson, {
          title: "Primary Course",
          url: "#",
        }),
        book: safeJsonParse<PairedResourceRef>(p.pairedBookJson, {
          title: "Canonical Book",
          url: "#",
        }),
        visual: safeJsonParse<PairedResourceRef>(p.pairedVisualJson, {
          title: "Visual Companion",
          url: "#",
        }),
      },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      modules: (p.modules ?? []).map((m: any) => ({
        id: m.id,
        orderIndex: m.orderIndex,
        code: m.code,
        title: m.title,
        concepts: m.concepts,
        completed: Boolean(m.completed),
        notes: m.notes ?? "",
      })),
    })
  );

  const courses: CourseOptionDTO[] = (record.courses ?? []).map(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (c: any) => ({
      id: c.id,
      courseKey: c.courseKey,
      orderIndex: c.orderIndex,
      title: c.title,
      shortTitle: c.shortTitle,
      instructor: c.instructor,
      platform: c.platform,
      platformBadge: c.platformBadge,
      url: c.url,
      style: c.style,
      handsOnLabel: c.handsOnLabel,
      duration: c.duration,
      cost: c.cost,
      bestFor: c.bestFor,
      metrics: {
        coverage: c.coverageScore,
        depth: c.depthScore,
        handsOn: c.handsOnScore,
        visual: c.visualScore,
      },
      purposeFit: safeJsonParse<Record<LearningPurposeId, number>>(
        c.purposeFitJson,
        {
          "mental-map": 80,
          career: 80,
          builder: 80,
          academic: 80,
          rapid: 80,
        }
      ),
      verdict: safeJsonParse<CourseVerdict>(c.verdictJson, {
        coverage: "",
        depth: "",
        style: "",
      }),
      runnerUpNote: c.runnerUpNote ?? "",
    })
  );

  const resources: LearningResourceDTO[] = (record.resources ?? []).map(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (r: any) => ({
      id: r.id,
      orderIndex: r.orderIndex,
      category: (r.category as ResourceCategory) || "course",
      title: r.title,
      provider: r.provider,
      cost: r.cost,
      phase: r.phaseLabel,
      purposeFit: r.purposeFit,
      color: (r.color as AccentTone) || "cobalt",
      monogram: r.monogram || undefined,
      visualMotif: r.visualMotif || undefined,
      desc: r.description,
      url: r.url,
      chaptersSummary: safeJsonParse<string[]>(r.chaptersJson, []),
    })
  );

  const chatMessages: ChatMessageDTO[] = (record.chatMessages ?? []).map(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (msg: any) => ({
      id: msg.id,
      blueprintId: msg.blueprintId,
      role: msg.role === "USER" ? "USER" : "ASSISTANT",
      content: msg.content,
      actions: safeJsonParse<ChatActionPayload | null>(msg.actionsJson, null),
      createdAt:
        msg.createdAt instanceof Date
          ? msg.createdAt.toISOString()
          : String(msg.createdAt ?? ""),
    })
  );

  return {
    id: record.id,
    slug: record.slug,
    title: record.title,
    domain: record.domain,
    subtitle: record.subtitle,
    timeline: record.timeline,
    experienceLevel: record.experienceLevel ?? "Complete Beginner",
    selectedPurpose:
      (record.selectedPurpose as LearningPurposeId) || "mental-map",
    dailyHours: Number(record.dailyHours ?? 3),
    isCustom: Boolean(record.isCustom),
    generationMode: record.generationMode ?? "CURATED",
    sequencePhilosophy: {
      formula: record.sequenceFormula,
      rationale: record.sequenceRationale,
    },
    purposeTriads: safeJsonParse<Record<LearningPurposeId, PurposeTriad>>(
      record.purposeTriadsJson,
      {} as Record<LearningPurposeId, PurposeTriad>
    ),
    knowledgeMap: safeJsonParse<KnowledgeMapData>(record.knowledgeMapJson, {
      title: `${record.title} — Foundational Knowledge Map`,
      caveat: "",
      pillars: [],
    }),
    progressionFlow: safeJsonParse<ProgressionFlowData>(
      record.progressionFlowJson,
      {
        title: `How the Layers Connect — ${record.title}`,
        caveat: "",
        layers: [],
      }
    ),
    phases,
    courses,
    heatmapTopics: safeJsonParse<HeatmapTopicRow[]>(
      record.heatmapTopicsJson,
      []
    ),
    resources,
    decisionMatrix: safeJsonParse<DecisionMatrixRow[]>(
      record.decisionMatrixJson,
      []
    ),
    schedule30Days: safeJsonParse<ScheduleBlock[]>(
      record.schedule30DaysJson,
      []
    ),
    dailyRoutine: safeJsonParse<RoutineSlice[]>(
      record.dailyRoutineJson,
      DEFAULT_DAILY_ROUTINE
    ),
    guardrails: safeJsonParse<GuardrailProtocol[]>(record.guardrailsJson, []),
    chatMessages,
  };
}

export async function listSkillSummaries(): Promise<SkillSummaryDTO[]> {
  const blueprints = await prisma.skillBlueprint.findMany({
    orderBy: [{ isCustom: "asc" }, { createdAt: "asc" }],
    include: {
      phases: {
        orderBy: { orderIndex: "asc" },
        include: {
          modules: {
            select: { completed: true },
          },
        },
      },
      _count: {
        select: {
          courses: true,
          resources: true,
        },
      },
    },
  });

  return blueprints.map((bp) => {
    const allModules = bp.phases.flatMap((p) => p.modules);
    return {
      id: bp.id,
      slug: bp.slug,
      title: bp.title,
      domain: bp.domain,
      timeline: bp.timeline,
      selectedPurpose: bp.selectedPurpose as LearningPurposeId,
      isCustom: bp.isCustom,
      generationMode: bp.generationMode,
      phaseCount: bp.phases.length,
      moduleCount: allModules.length,
      completedModuleCount: allModules.filter((m) => m.completed).length,
      courseCount: bp._count.courses,
      resourceCount: bp._count.resources,
      phases: bp.phases.map((ph) => ({
        id: ph.id,
        phaseKey: ph.phaseKey,
        title: ph.title,
        color: (ph.color as AccentTone) || "cobalt",
        done: ph.modules.filter((m) => m.completed).length,
        total: ph.modules.length,
      })),
    };
  });
}

export async function persistBlueprintToDb(
  raw: RawBlueprintInput,
  options?: { ensureUniqueSlug?: boolean }
) {
  let baseSlug = raw.slug || raw.id || slugify(raw.title);
  if (!baseSlug) baseSlug = `skill-${Date.now()}`;

  let finalSlug = baseSlug;
  if (options?.ensureUniqueSlug) {
    const existing = await prisma.skillBlueprint.findUnique({
      where: { slug: finalSlug },
      select: { id: true },
    });
    if (existing) {
      finalSlug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
    }
  }

  const created = await prisma.skillBlueprint.create({
    data: {
      slug: finalSlug,
      title: raw.title,
      domain: raw.domain,
      subtitle: raw.subtitle,
      timeline: raw.timeline || "12–16 Weeks",
      experienceLevel: raw.experienceLevel || "Complete Beginner",
      selectedPurpose: raw.selectedPurpose || "mental-map",
      dailyHours: raw.dailyHours ?? 3,
      isCustom: Boolean(raw.isCustom),
      generationMode: raw.generationMode || (raw.isCustom ? "SYNTHESIS_ENGINE" : "CURATED"),
      sequenceFormula: raw.sequencePhilosophy.formula,
      sequenceRationale: raw.sequencePhilosophy.rationale,
      purposeTriadsJson: JSON.stringify(raw.purposeTriads),
      knowledgeMapJson: JSON.stringify(raw.knowledgeMap),
      progressionFlowJson: JSON.stringify(raw.progressionFlow),
      heatmapTopicsJson: JSON.stringify(raw.heatmapTopics),
      decisionMatrixJson: JSON.stringify(raw.decisionMatrix),
      schedule30DaysJson: JSON.stringify(raw.schedule30Days),
      dailyRoutineJson: JSON.stringify(raw.dailyRoutine ?? DEFAULT_DAILY_ROUTINE),
      guardrailsJson: JSON.stringify(raw.guardrails),
      phases: {
        create: raw.phases.map((phase, idx) => ({
          phaseKey: phase.id || `phase-${idx + 1}`,
          orderIndex: idx,
          stageTag: phase.stageTag,
          title: phase.title,
          duration: phase.duration,
          color: phase.color || "cobalt",
          prerequisiteFrom: phase.prerequisiteFrom,
          whyNotSkip: phase.whyNotSkip,
          syllabusLabel: phase.syllabusLabel,
          pairedCourseJson: JSON.stringify(phase.pairedResources.course),
          pairedBookJson: JSON.stringify(phase.pairedResources.book),
          pairedVisualJson: JSON.stringify(phase.pairedResources.visual),
          modules: {
            create: phase.modules.map((mod, mIdx) => ({
              orderIndex: mIdx,
              code: mod.code,
              title: mod.title,
              concepts: mod.concepts,
              completed: false,
              notes: "",
            })),
          },
        })),
      },
      courses: {
        create: raw.courses.map((course, idx) => ({
          courseKey: course.id || `course-${idx + 1}`,
          orderIndex: idx,
          title: course.title,
          shortTitle: course.shortTitle,
          instructor: course.instructor,
          platform: course.platform,
          platformBadge: course.platformBadge,
          url: course.url,
          style: course.style,
          handsOnLabel: course.handsOnLabel,
          duration: course.duration,
          cost: course.cost,
          bestFor: course.bestFor,
          coverageScore: Math.round(course.metrics.coverage),
          depthScore: Math.round(course.metrics.depth),
          handsOnScore: Math.round(course.metrics.handsOn),
          visualScore: Math.round(course.metrics.visual),
          purposeFitJson: JSON.stringify(course.purposeFit),
          verdictJson: JSON.stringify(course.verdict),
          runnerUpNote: course.runnerUpNote || "",
        })),
      },
      resources: {
        create: raw.resources.map((res, idx) => ({
          orderIndex: idx,
          category: res.category,
          title: res.title,
          provider: res.provider,
          cost: res.cost || "Free",
          phaseLabel: res.phase || "Phase 01",
          purposeFit: res.purposeFit || "Mental Map",
          color: res.color || "cobalt",
          monogram: res.monogram || "",
          visualMotif: res.visualMotif || "",
          description: res.desc,
          url: res.url,
          chaptersJson: JSON.stringify(res.chaptersSummary ?? []),
        })),
      },
      chatMessages: {
        create: [
          {
            role: "ASSISTANT",
            content: `Welcome to your **${raw.title}** Learning Atlas. I am grounded in all **${raw.phases.length} sequenced phases**, **${raw.courses.length} cross-platform courses**, and **${raw.resources.length} curated resources** in your database.\n\nAsk me to compare two courses for your budget or learning style, switch your learning purpose, explain why a phase belongs in its exact position, or map a brand-new skill.`,
            actionsJson: JSON.stringify({}),
          },
        ],
      },
    },
    include: BLUEPRINT_INCLUDE,
  });

  return serializeBlueprint(created);
}
