import type { SupabaseClient } from "@supabase/supabase-js";
import { slugify } from "@/lib/utils";
import {
  DEFAULT_DAILY_ROUTINE,
  type RawBlueprintInput,
} from "@/lib/skill-serializer";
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

interface BlueprintRow {
  id: string;
  user_id: string | null;
  is_public: boolean;
  slug: string;
  title: string;
  domain: string;
  subtitle: string;
  timeline: string;
  experience_level: string;
  selected_purpose: string;
  daily_hours: number;
  is_custom: boolean;
  generation_mode: string;
  sequence_formula: string;
  sequence_rationale: string;
  purpose_triads: Record<LearningPurposeId, PurposeTriad> | null;
  knowledge_map: KnowledgeMapData | null;
  progression_flow: ProgressionFlowData | null;
  heatmap_topics: HeatmapTopicRow[] | null;
  decision_matrix: DecisionMatrixRow[] | null;
  schedule_30_days: ScheduleBlock[] | null;
  daily_routine: RoutineSlice[] | null;
  guardrails: GuardrailProtocol[] | null;
  created_at: string;
  updated_at: string;
}

interface PhaseRow {
  id: string;
  blueprint_id: string;
  phase_key: string;
  order_index: number;
  stage_tag: string;
  title: string;
  duration: string;
  color: string;
  prerequisite_from: string;
  why_not_skip: string;
  syllabus_label: string;
  paired_course: PairedResourceRef | null;
  paired_book: PairedResourceRef | null;
  paired_visual: PairedResourceRef | null;
}

interface ModuleRow {
  id: string;
  phase_id: string;
  blueprint_id: string;
  order_index: number;
  code: string;
  title: string;
  concepts: string;
}

interface CourseRow {
  id: string;
  blueprint_id: string;
  course_key: string;
  order_index: number;
  title: string;
  short_title: string;
  instructor: string;
  platform: string;
  platform_badge: string;
  url: string;
  style: string;
  hands_on_label: string;
  duration: string;
  cost: string;
  best_for: string;
  coverage_score: number;
  depth_score: number;
  hands_on_score: number;
  visual_score: number;
  purpose_fit: Record<LearningPurposeId, number> | null;
  verdict: CourseVerdict | null;
  runner_up_note: string;
}

interface ResourceRow {
  id: string;
  blueprint_id: string;
  user_id: string | null;
  order_index: number;
  category: string;
  title: string;
  provider: string;
  cost: string;
  phase_label: string;
  purpose_fit: string;
  color: string;
  monogram: string;
  visual_motif: string;
  description: string;
  url: string;
  chapters: string[] | null;
}

interface ChatRow {
  id: string;
  blueprint_id: string;
  user_id: string;
  role: "USER" | "ASSISTANT";
  content: string;
  actions: ChatActionPayload | null;
  created_at: string;
}

interface UserPrefRow {
  blueprint_id: string;
  selected_purpose: string;
  daily_hours: number;
}

interface UserProgressRow {
  module_id: string;
  blueprint_id: string;
  completed: boolean;
  notes: string;
}

const DEFAULT_PAIRED: PairedResourceRef = {
  title: "Recommended Reference",
  url: "https://roadmap.sh",
};

const DEFAULT_VERDICT: CourseVerdict = {
  coverage: "Covers core concepts across the primary curriculum phases.",
  depth: "Balanced conceptual theory and practical exercises.",
  style: "Structured, milestone-oriented instruction.",
};

const DEFAULT_PURPOSE_FIT: Record<LearningPurposeId, number> = {
  "mental-map": 82,
  career: 82,
  builder: 82,
  academic: 78,
  rapid: 80,
};

function hydrateBlueprintDto(params: {
  bp: BlueprintRow;
  phases: PhaseRow[];
  modules: ModuleRow[];
  courses: CourseRow[];
  resources: ResourceRow[];
  chatMessages: ChatRow[];
  pref?: UserPrefRow | null;
  progressMap: Map<string, { completed: boolean; notes: string }>;
}): SkillBlueprintDTO {
  const {
    bp,
    phases,
    modules,
    courses,
    resources,
    chatMessages,
    pref,
    progressMap,
  } = params;

  const modulesByPhase = new Map<string, ModuleRow[]>();
  for (const mod of modules) {
    const arr = modulesByPhase.get(mod.phase_id) ?? [];
    arr.push(mod);
    modulesByPhase.set(mod.phase_id, arr);
  }

  const mappedPhases: SkillPhaseDTO[] = [...phases]
    .sort((a, b) => a.order_index - b.order_index)
    .map((phase) => {
      const phaseMods = (modulesByPhase.get(phase.id) ?? []).sort(
        (a, b) => a.order_index - b.order_index
      );
      return {
        id: phase.id,
        phaseKey: phase.phase_key,
        orderIndex: phase.order_index,
        stageTag: phase.stage_tag,
        title: phase.title,
        duration: phase.duration,
        color: (phase.color as AccentTone) || "cobalt",
        prerequisiteFrom: phase.prerequisite_from,
        whyNotSkip: phase.why_not_skip,
        syllabusLabel: phase.syllabus_label,
        pairedResources: {
          course: phase.paired_course ?? DEFAULT_PAIRED,
          book: phase.paired_book ?? DEFAULT_PAIRED,
          visual: phase.paired_visual ?? DEFAULT_PAIRED,
        },
        modules: phaseMods.map((mod) => {
          const prog = progressMap.get(mod.id);
          return {
            id: mod.id,
            orderIndex: mod.order_index,
            code: mod.code,
            title: mod.title,
            concepts: mod.concepts,
            completed: prog?.completed ?? false,
            notes: prog?.notes ?? "",
          };
        }),
      };
    });

  const mappedCourses: CourseOptionDTO[] = [...courses]
    .sort((a, b) => a.order_index - b.order_index)
    .map((c) => ({
      id: c.id,
      courseKey: c.course_key,
      orderIndex: c.order_index,
      title: c.title,
      shortTitle: c.short_title,
      instructor: c.instructor,
      platform: c.platform,
      platformBadge: c.platform_badge,
      url: c.url,
      style: c.style,
      handsOnLabel: c.hands_on_label,
      duration: c.duration,
      cost: c.cost,
      bestFor: c.best_for,
      metrics: {
        coverage: c.coverage_score,
        depth: c.depth_score,
        handsOn: c.hands_on_score,
        visual: c.visual_score,
      },
      purposeFit: c.purpose_fit ?? DEFAULT_PURPOSE_FIT,
      verdict: c.verdict ?? DEFAULT_VERDICT,
      runnerUpNote: c.runner_up_note,
    }));

  const mappedResources: LearningResourceDTO[] = [...resources]
    .sort((a, b) => a.order_index - b.order_index)
    .map((r) => ({
      id: r.id,
      orderIndex: r.order_index,
      category: (r.category as ResourceCategory) || "article",
      title: r.title,
      provider: r.provider,
      cost: r.cost,
      phase: r.phase_label,
      purposeFit: r.purpose_fit,
      color: (r.color as AccentTone) || "cobalt",
      monogram: r.monogram || undefined,
      visualMotif: r.visual_motif || undefined,
      desc: r.description,
      url: r.url,
      chaptersSummary: Array.isArray(r.chapters) && r.chapters.length > 0 ? r.chapters : undefined,
    }));

  const mappedChats: ChatMessageDTO[] = [...chatMessages]
    .sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )
    .map((msg) => ({
      id: msg.id,
      blueprintId: msg.blueprint_id,
      role: msg.role,
      content: msg.content,
      actions:
        msg.actions && Object.keys(msg.actions).length > 0
          ? msg.actions
          : null,
      createdAt: msg.created_at,
    }));

  return {
    id: bp.id,
    slug: bp.slug,
    title: bp.title,
    domain: bp.domain,
    subtitle: bp.subtitle,
    timeline: bp.timeline,
    experienceLevel: bp.experience_level,
    selectedPurpose: (pref?.selected_purpose ??
      bp.selected_purpose) as LearningPurposeId,
    dailyHours: pref?.daily_hours ?? bp.daily_hours,
    isCustom: bp.is_custom,
    generationMode: bp.generation_mode,
    sequencePhilosophy: {
      formula: bp.sequence_formula,
      rationale: bp.sequence_rationale,
    },
    purposeTriads: (bp.purpose_triads ?? {}) as Record<
      LearningPurposeId,
      PurposeTriad
    >,
    knowledgeMap: bp.knowledge_map ?? {
      title: `${bp.title} Knowledge Map`,
      caveat: "",
      pillars: [],
    },
    progressionFlow: bp.progression_flow ?? {
      title: "Dependency Sequence",
      caveat: "",
      layers: [],
    },
    phases: mappedPhases,
    courses: mappedCourses,
    heatmapTopics: Array.isArray(bp.heatmap_topics) ? bp.heatmap_topics : [],
    resources: mappedResources,
    decisionMatrix: Array.isArray(bp.decision_matrix)
      ? bp.decision_matrix
      : [],
    schedule30Days: Array.isArray(bp.schedule_30_days)
      ? bp.schedule_30_days
      : [],
    dailyRoutine:
      Array.isArray(bp.daily_routine) && bp.daily_routine.length > 0
        ? bp.daily_routine
        : DEFAULT_DAILY_ROUTINE,
    guardrails: Array.isArray(bp.guardrails) ? bp.guardrails : [],
    chatMessages: mappedChats,
  };
}

export async function listVisibleBlueprintSummaries(
  supabase: SupabaseClient,
  userId?: string | null
): Promise<SkillSummaryDTO[]> {
  const [
    { data: blueprints, error: bpErr },
    { data: phases },
    { data: modules },
    { data: courses },
    { data: resources },
    prefsRes,
    progressRes,
  ] = await Promise.all([
    supabase
      .from("skill_blueprints")
      .select(
        "id, slug, title, domain, timeline, selected_purpose, daily_hours, is_custom, generation_mode, created_at"
      )
      .order("is_custom", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("skill_phases")
      .select("id, blueprint_id, phase_key, title, color, order_index")
      .order("order_index", { ascending: true }),
    supabase
      .from("syllabus_modules")
      .select("id, phase_id, blueprint_id"),
    supabase.from("course_options").select("id, blueprint_id"),
    supabase.from("learning_resources").select("id, blueprint_id"),
    userId
      ? supabase
          .from("user_blueprint_preferences")
          .select("blueprint_id, selected_purpose, daily_hours")
          .eq("user_id", userId)
      : Promise.resolve({ data: [] as UserPrefRow[] }),
    userId
      ? supabase
          .from("user_module_progress")
          .select("module_id, blueprint_id, completed")
          .eq("user_id", userId)
          .eq("completed", true)
      : Promise.resolve({ data: [] as Array<{ module_id: string }> }),
  ]);

  if (bpErr) {
    throw new Error(`Failed to list blueprints: ${bpErr.message}`);
  }

  const completedSet = new Set(
    ((progressRes.data ?? []) as Array<{ module_id: string }>).map(
      (p) => p.module_id
    )
  );
  const prefMap = new Map(
    ((prefsRes.data ?? []) as UserPrefRow[]).map((p) => [p.blueprint_id, p])
  );

  const phasesByBp = new Map<
    string,
    Array<{ id: string; phase_key: string; title: string; color: string; order_index: number }>
  >();
  for (const ph of phases ?? []) {
    const list = phasesByBp.get(ph.blueprint_id) ?? [];
    list.push(ph);
    phasesByBp.set(ph.blueprint_id, list);
  }

  const modsByPhase = new Map<string, Array<{ id: string }>>();
  for (const m of modules ?? []) {
    const list = modsByPhase.get(m.phase_id) ?? [];
    list.push({ id: m.id });
    modsByPhase.set(m.phase_id, list);
  }

  const courseCounts = new Map<string, number>();
  for (const c of courses ?? []) {
    courseCounts.set(c.blueprint_id, (courseCounts.get(c.blueprint_id) ?? 0) + 1);
  }

  const resourceCounts = new Map<string, number>();
  for (const r of resources ?? []) {
    resourceCounts.set(
      r.blueprint_id,
      (resourceCounts.get(r.blueprint_id) ?? 0) + 1
    );
  }

  return (blueprints ?? []).map((bp) => {
    const bpPhases = (phasesByBp.get(bp.id) ?? []).sort(
      (a, b) => a.order_index - b.order_index
    );
    const phaseSummaries = bpPhases.map((ph) => {
      const phMods = modsByPhase.get(ph.id) ?? [];
      return {
        id: ph.id,
        phaseKey: ph.phase_key,
        title: ph.title,
        color: (ph.color as AccentTone) || "cobalt",
        done: phMods.filter((m) => completedSet.has(m.id)).length,
        total: phMods.length,
      };
    });

    const totalMods = phaseSummaries.reduce((acc, p) => acc + p.total, 0);
    const doneMods = phaseSummaries.reduce((acc, p) => acc + p.done, 0);
    const pref = prefMap.get(bp.id);

    return {
      id: bp.id,
      slug: bp.slug,
      title: bp.title,
      domain: bp.domain,
      timeline: bp.timeline,
      selectedPurpose: (pref?.selected_purpose ??
        bp.selected_purpose) as LearningPurposeId,
      isCustom: bp.is_custom,
      generationMode: bp.generation_mode,
      phaseCount: phaseSummaries.length,
      moduleCount: totalMods,
      completedModuleCount: doneMods,
      courseCount: courseCounts.get(bp.id) ?? 0,
      resourceCount: resourceCounts.get(bp.id) ?? 0,
      phases: phaseSummaries,
    };
  });
}

export async function getFullBlueprint(
  supabase: SupabaseClient,
  params: { idOrSlug?: string | null; userId?: string | null }
): Promise<SkillBlueprintDTO | null> {
  const { idOrSlug, userId } = params;

  let bpRow: BlueprintRow | null = null;

  if (idOrSlug) {
    const clean = idOrSlug.trim();
    const { data: byId } = await supabase
      .from("skill_blueprints")
      .select("*")
      .eq("id", clean)
      .maybeSingle();

    if (byId) {
      bpRow = byId as BlueprintRow;
    } else {
      const { data: bySlug } = await supabase
        .from("skill_blueprints")
        .select("*")
        .eq("slug", clean)
        .order("is_custom", { ascending: false })
        .limit(1)
        .maybeSingle();
      bpRow = (bySlug as BlueprintRow | null) ?? null;
    }
  } else {
    const { data: first } = await supabase
      .from("skill_blueprints")
      .select("*")
      .order("is_custom", { ascending: true })
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    bpRow = (first as BlueprintRow | null) ?? null;
  }

  if (!bpRow) return null;

  const [
    phasesRes,
    modulesRes,
    coursesRes,
    resourcesRes,
    chatRes,
    prefRes,
    progressRes,
  ] = await Promise.all([
    supabase
      .from("skill_phases")
      .select("*")
      .eq("blueprint_id", bpRow.id)
      .order("order_index", { ascending: true }),
    supabase
      .from("syllabus_modules")
      .select("*")
      .eq("blueprint_id", bpRow.id)
      .order("order_index", { ascending: true }),
    supabase
      .from("course_options")
      .select("*")
      .eq("blueprint_id", bpRow.id)
      .order("order_index", { ascending: true }),
    supabase
      .from("learning_resources")
      .select("*")
      .eq("blueprint_id", bpRow.id)
      .order("order_index", { ascending: true }),
    userId
      ? supabase
          .from("chat_messages")
          .select("*")
          .eq("blueprint_id", bpRow.id)
          .eq("user_id", userId)
          .order("created_at", { ascending: true })
      : Promise.resolve({ data: [] as ChatRow[] }),
    userId
      ? supabase
          .from("user_blueprint_preferences")
          .select("blueprint_id, selected_purpose, daily_hours")
          .eq("blueprint_id", bpRow.id)
          .eq("user_id", userId)
          .maybeSingle()
      : Promise.resolve({ data: null as UserPrefRow | null }),
    userId
      ? supabase
          .from("user_module_progress")
          .select("module_id, blueprint_id, completed, notes")
          .eq("blueprint_id", bpRow.id)
          .eq("user_id", userId)
      : Promise.resolve({ data: [] as UserProgressRow[] }),
  ]);

  const progressMap = new Map<string, { completed: boolean; notes: string }>();
  for (const row of (progressRes.data ?? []) as UserProgressRow[]) {
    progressMap.set(row.module_id, {
      completed: Boolean(row.completed),
      notes: row.notes ?? "",
    });
  }

  return hydrateBlueprintDto({
    bp: bpRow,
    phases: (phasesRes.data ?? []) as PhaseRow[],
    modules: (modulesRes.data ?? []) as ModuleRow[],
    courses: (coursesRes.data ?? []) as CourseRow[],
    resources: (resourcesRes.data ?? []) as ResourceRow[],
    chatMessages: (chatRes.data ?? []) as ChatRow[],
    pref: (prefRes.data as UserPrefRow | null) ?? null,
    progressMap,
  });
}

export async function listAllHydratedBlueprints(
  supabase: SupabaseClient,
  userId?: string | null
): Promise<SkillBlueprintDTO[]> {
  const [
    bpsRes,
    phasesRes,
    modulesRes,
    coursesRes,
    resourcesRes,
    prefsRes,
    progressRes,
  ] = await Promise.all([
    supabase
      .from("skill_blueprints")
      .select("*")
      .order("is_custom", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("skill_phases")
      .select("*")
      .order("order_index", { ascending: true }),
    supabase
      .from("syllabus_modules")
      .select("*")
      .order("order_index", { ascending: true }),
    supabase
      .from("course_options")
      .select("*")
      .order("order_index", { ascending: true }),
    supabase
      .from("learning_resources")
      .select("*")
      .order("order_index", { ascending: true }),
    userId
      ? supabase
          .from("user_blueprint_preferences")
          .select("blueprint_id, selected_purpose, daily_hours")
          .eq("user_id", userId)
      : Promise.resolve({ data: [] as UserPrefRow[] }),
    userId
      ? supabase
          .from("user_module_progress")
          .select("module_id, blueprint_id, completed, notes")
          .eq("user_id", userId)
      : Promise.resolve({ data: [] as UserProgressRow[] }),
  ]);

  const phasesByBp = new Map<string, PhaseRow[]>();
  for (const p of (phasesRes.data ?? []) as PhaseRow[]) {
    const arr = phasesByBp.get(p.blueprint_id) ?? [];
    arr.push(p);
    phasesByBp.set(p.blueprint_id, arr);
  }

  const modsByBp = new Map<string, ModuleRow[]>();
  for (const m of (modulesRes.data ?? []) as ModuleRow[]) {
    const arr = modsByBp.get(m.blueprint_id) ?? [];
    arr.push(m);
    modsByBp.set(m.blueprint_id, arr);
  }

  const coursesByBp = new Map<string, CourseRow[]>();
  for (const c of (coursesRes.data ?? []) as CourseRow[]) {
    const arr = coursesByBp.get(c.blueprint_id) ?? [];
    arr.push(c);
    coursesByBp.set(c.blueprint_id, arr);
  }

  const resourcesByBp = new Map<string, ResourceRow[]>();
  for (const r of (resourcesRes.data ?? []) as ResourceRow[]) {
    const arr = resourcesByBp.get(r.blueprint_id) ?? [];
    arr.push(r);
    resourcesByBp.set(r.blueprint_id, arr);
  }

  const prefMap = new Map(
    ((prefsRes.data ?? []) as UserPrefRow[]).map((p) => [p.blueprint_id, p])
  );
  const progressMap = new Map<string, { completed: boolean; notes: string }>();
  for (const pr of (progressRes.data ?? []) as UserProgressRow[]) {
    progressMap.set(pr.module_id, {
      completed: Boolean(pr.completed),
      notes: pr.notes ?? "",
    });
  }

  return ((bpsRes.data ?? []) as BlueprintRow[]).map((bp) =>
    hydrateBlueprintDto({
      bp,
      phases: phasesByBp.get(bp.id) ?? [],
      modules: modsByBp.get(bp.id) ?? [],
      courses: coursesByBp.get(bp.id) ?? [],
      resources: resourcesByBp.get(bp.id) ?? [],
      chatMessages: [],
      pref: prefMap.get(bp.id) ?? null,
      progressMap,
    })
  );
}

export async function getDatabaseStats(
  supabase: SupabaseClient,
  userId?: string | null
) {
  const [bp, ph, mod, co, res, chat] = await Promise.all([
    supabase
      .from("skill_blueprints")
      .select("id", { count: "exact", head: true }),
    supabase.from("skill_phases").select("id", { count: "exact", head: true }),
    supabase
      .from("syllabus_modules")
      .select("id", { count: "exact", head: true }),
    supabase
      .from("course_options")
      .select("id", { count: "exact", head: true }),
    supabase
      .from("learning_resources")
      .select("id", { count: "exact", head: true }),
    userId
      ? supabase
          .from("chat_messages")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId)
      : Promise.resolve({ count: 0 }),
  ]);

  return {
    blueprints: bp.count ?? 0,
    phases: ph.count ?? 0,
    modules: mod.count ?? 0,
    courses: co.count ?? 0,
    resources: res.count ?? 0,
    chatMessages: chat.count ?? 0,
  };
}

export async function createCustomBlueprintInSupabase(
  supabase: SupabaseClient,
  userId: string,
  raw: RawBlueprintInput
): Promise<SkillBlueprintDTO> {
  let baseSlug = raw.slug || raw.id || slugify(raw.title);
  if (!baseSlug) baseSlug = `skill-${Date.now()}`;
  const uniqueSuffix = Math.random().toString(36).slice(2, 6);
  const finalSlug = `${baseSlug}-${uniqueSuffix}`;
  const blueprintId = crypto.randomUUID();

  const { error: bpErr } = await supabase.from("skill_blueprints").insert({
    id: blueprintId,
    user_id: userId,
    is_public: false,
    slug: finalSlug,
    title: raw.title,
    domain: raw.domain,
    subtitle: raw.subtitle,
    timeline: raw.timeline || "12–16 Weeks",
    experience_level: raw.experienceLevel || "Complete Beginner",
    selected_purpose: raw.selectedPurpose || "mental-map",
    daily_hours: raw.dailyHours ?? 3,
    is_custom: true,
    generation_mode: raw.generationMode || "LLM",
    sequence_formula: raw.sequencePhilosophy.formula,
    sequence_rationale: raw.sequencePhilosophy.rationale,
    purpose_triads: raw.purposeTriads,
    knowledge_map: raw.knowledgeMap,
    progression_flow: raw.progressionFlow,
    heatmap_topics: raw.heatmapTopics,
    decision_matrix: raw.decisionMatrix,
    schedule_30_days: raw.schedule30Days,
    daily_routine: raw.dailyRoutine ?? DEFAULT_DAILY_ROUTINE,
    guardrails: raw.guardrails,
  });

  if (bpErr) {
    throw new Error(`Failed to create blueprint: ${bpErr.message}`);
  }

  const phaseRows: Array<Record<string, unknown>> = [];
  const moduleRows: Array<Record<string, unknown>> = [];

  raw.phases.forEach((phase, idx) => {
    const phaseId = crypto.randomUUID();
    phaseRows.push({
      id: phaseId,
      blueprint_id: blueprintId,
      phase_key: phase.id || `phase-${idx + 1}`,
      order_index: idx,
      stage_tag: phase.stageTag,
      title: phase.title,
      duration: phase.duration,
      color: phase.color || "cobalt",
      prerequisite_from: phase.prerequisiteFrom,
      why_not_skip: phase.whyNotSkip,
      syllabus_label: phase.syllabusLabel,
      paired_course: phase.pairedResources.course,
      paired_book: phase.pairedResources.book,
      paired_visual: phase.pairedResources.visual,
    });

    phase.modules.forEach((mod, mIdx) => {
      moduleRows.push({
        id: crypto.randomUUID(),
        phase_id: phaseId,
        blueprint_id: blueprintId,
        order_index: mIdx,
        code: mod.code,
        title: mod.title,
        concepts: mod.concepts,
      });
    });
  });

  const courseRows = raw.courses.map((course, idx) => ({
    id: crypto.randomUUID(),
    blueprint_id: blueprintId,
    course_key: course.id || `course-${idx + 1}`,
    order_index: idx,
    title: course.title,
    short_title: course.shortTitle,
    instructor: course.instructor,
    platform: course.platform,
    platform_badge: course.platformBadge,
    url: course.url,
    style: course.style,
    hands_on_label: course.handsOnLabel,
    duration: course.duration,
    cost: course.cost,
    best_for: course.bestFor,
    coverage_score: Math.round(course.metrics.coverage),
    depth_score: Math.round(course.metrics.depth),
    hands_on_score: Math.round(course.metrics.handsOn),
    visual_score: Math.round(course.metrics.visual),
    purpose_fit: course.purposeFit,
    verdict: course.verdict,
    runner_up_note: course.runnerUpNote || "",
  }));

  const resourceRows = raw.resources.map((res, idx) => ({
    id: crypto.randomUUID(),
    blueprint_id: blueprintId,
    user_id: userId,
    order_index: idx,
    category: res.category,
    title: res.title,
    provider: res.provider,
    cost: res.cost || "Free",
    phase_label: res.phase || "Phase 01",
    purpose_fit: res.purposeFit || "Mental Map",
    color: res.color || "cobalt",
    monogram: res.monogram || "",
    visual_motif: res.visualMotif || "",
    description: res.desc,
    url: res.url,
    chapters: res.chaptersSummary ?? [],
  }));

  if (phaseRows.length > 0) {
    const { error } = await supabase.from("skill_phases").insert(phaseRows);
    if (error) throw new Error(`Failed to insert phases: ${error.message}`);
  }

  const [modInsert, courseInsert, resInsert] = await Promise.all([
    moduleRows.length > 0
      ? supabase.from("syllabus_modules").insert(moduleRows)
      : Promise.resolve({ error: null }),
    courseRows.length > 0
      ? supabase.from("course_options").insert(courseRows)
      : Promise.resolve({ error: null }),
    resourceRows.length > 0
      ? supabase.from("learning_resources").insert(resourceRows)
      : Promise.resolve({ error: null }),
  ]);

  if (modInsert.error) {
    throw new Error(`Failed to insert modules: ${modInsert.error.message}`);
  }
  if (courseInsert.error) {
    throw new Error(`Failed to insert courses: ${courseInsert.error.message}`);
  }
  if (resInsert.error) {
    throw new Error(`Failed to insert resources: ${resInsert.error.message}`);
  }

  const hydrated = await getFullBlueprint(supabase, {
    idOrSlug: blueprintId,
    userId,
  });
  if (!hydrated) {
    throw new Error("Created blueprint could not be hydrated");
  }
  return hydrated;
}

export async function updateUserBlueprintPreferences(
  supabase: SupabaseClient,
  userId: string,
  blueprintId: string,
  updates: { selectedPurpose?: LearningPurposeId; dailyHours?: number }
) {
  const { data: existing } = await supabase
    .from("user_blueprint_preferences")
    .select("selected_purpose, daily_hours")
    .eq("user_id", userId)
    .eq("blueprint_id", blueprintId)
    .maybeSingle();

  const { data: bp } = await supabase
    .from("skill_blueprints")
    .select("selected_purpose, daily_hours")
    .eq("id", blueprintId)
    .maybeSingle();

  const nextPurpose =
    updates.selectedPurpose ??
    existing?.selected_purpose ??
    bp?.selected_purpose ??
    "mental-map";
  const nextHours =
    updates.dailyHours ?? existing?.daily_hours ?? bp?.daily_hours ?? 3;

  const { error } = await supabase.from("user_blueprint_preferences").upsert(
    {
      user_id: userId,
      blueprint_id: blueprintId,
      selected_purpose: nextPurpose,
      daily_hours: nextHours,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,blueprint_id" }
  );

  if (error) {
    throw new Error(`Failed to save preferences: ${error.message}`);
  }
}

export async function upsertUserModuleProgress(
  supabase: SupabaseClient,
  userId: string,
  moduleId: string,
  updates: { completed?: boolean; notes?: string }
) {
  const { data: mod, error: modErr } = await supabase
    .from("syllabus_modules")
    .select("id, blueprint_id")
    .eq("id", moduleId)
    .maybeSingle();

  if (modErr || !mod) {
    return null;
  }

  const { data: existing } = await supabase
    .from("user_module_progress")
    .select("completed, notes")
    .eq("user_id", userId)
    .eq("module_id", moduleId)
    .maybeSingle();

  const nextCompleted =
    typeof updates.completed === "boolean"
      ? updates.completed
      : (existing?.completed ?? false);
  const nextNotes =
    typeof updates.notes === "string" ? updates.notes : (existing?.notes ?? "");

  const { error } = await supabase.from("user_module_progress").upsert(
    {
      user_id: userId,
      module_id: moduleId,
      blueprint_id: mod.blueprint_id,
      completed: nextCompleted,
      notes: nextNotes,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,module_id" }
  );

  if (error) {
    throw new Error(`Failed to save module progress: ${error.message}`);
  }

  return {
    id: moduleId,
    blueprintId: mod.blueprint_id,
    completed: nextCompleted,
    notes: nextNotes,
  };
}
