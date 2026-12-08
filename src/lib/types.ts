export type LearningPurposeId =
  | "mental-map"
  | "career"
  | "builder"
  | "academic"
  | "rapid";

export type AccentTone =
  | "slate"
  | "cobalt"
  | "teal"
  | "emerald"
  | "violet"
  | "amber"
  | "rose";

export type ResourceCategory =
  | "course"
  | "book"
  | "article"
  | "visual"
  | "project";

export type CoverageLevel = "deep" | "core" | "brief" | "none";

export interface PurposeDefinition {
  id: LearningPurposeId;
  title: string;
  shortLabel: string;
  description: string;
  icon: "compass" | "briefcase" | "terminal" | "book" | "zap";
  routineTip: string;
  weights: {
    coverage: number;
    depth: number;
    handsOn: number;
    visual: number;
  };
}

export const LEARNING_PURPOSES: PurposeDefinition[] = [
  {
    id: "mental-map",
    title: "Mental Map & Visual Intuition",
    shortLabel: "Mental Map",
    description:
      "Understand the whole ecosystem, core intuition & how every layer connects.",
    icon: "compass",
    routineTip:
      "Mental Map focus: pair visual intuition sandboxes with end-of-day concept-map synthesis so every layer clicks together before memorizing syntax.",
    weights: { coverage: 0.35, depth: 0.2, handsOn: 0.15, visual: 0.3 },
  },
  {
    id: "career",
    title: "Career & Job-Ready Mastery",
    shortLabel: "Career Mastery",
    description:
      "Structured portfolio, industry stack & interview-ready depth.",
    icon: "briefcase",
    routineTip:
      "Career Mastery focus: follow the structured course track closely and turn every phase checkpoint into a documented portfolio artifact.",
    weights: { coverage: 0.3, depth: 0.25, handsOn: 0.3, visual: 0.15 },
  },
  {
    id: "builder",
    title: "Hands-On Builder",
    shortLabel: "Hands-On Builder",
    description:
      "Code-first execution, real implementations & shipping systems.",
    icon: "terminal",
    routineTip:
      "Builder focus: bias your visualization & lab block toward coding from scratch, debugging real edge cases, and shipping mini-systems weekly.",
    weights: { coverage: 0.15, depth: 0.25, handsOn: 0.45, visual: 0.15 },
  },
  {
    id: "academic",
    title: "Academic & First-Principles Depth",
    shortLabel: "First-Principles",
    description:
      "Mathematical rigor, canonical textbooks & theoretical foundations.",
    icon: "book",
    routineTip:
      "First-Principles focus: treat the canonical textbook as your spine—derive core principles on paper before verifying with lectures or code.",
    weights: { coverage: 0.25, depth: 0.45, handsOn: 0.15, visual: 0.15 },
  },
  {
    id: "rapid",
    title: "30-Day Rapid Literacy",
    shortLabel: "30-Day Literacy",
    description:
      "High-signal essentials, terminology & practical decision frameworks.",
    icon: "zap",
    routineTip:
      "30-Day Literacy focus: prioritize high-signal visual explainers, architectural overview modules, and the 30-day sprint schedule.",
    weights: { coverage: 0.3, depth: 0.1, handsOn: 0.25, visual: 0.35 },
  },
];

export interface TriadItem {
  role: string;
  title: string;
  provider: string;
  monogram: string;
  kicker: string;
  color: AccentTone;
  why: string;
  url: string;
}

export interface PurposeTriad {
  note: string;
  course: TriadItem;
  book: TriadItem;
  visual: TriadItem;
}

export interface KnowledgeTopic {
  name: string;
  detail: string;
  phaseId: string;
}

export interface KnowledgePillar {
  id: string;
  name: string;
  color: AccentTone;
  phaseId: string;
  summary: string;
  topics: KnowledgeTopic[];
}

export interface KnowledgeMapData {
  title: string;
  caveat: string;
  pillars: KnowledgePillar[];
}

export interface ProgressionLayer {
  num: string;
  name: string;
  concepts: string;
  pairing: string;
  color: AccentTone;
  phaseId: string;
}

export interface ProgressionFlowData {
  title: string;
  caveat: string;
  layers: ProgressionLayer[];
}

export interface PairedResourceRef {
  title: string;
  author?: string;
  platform?: string;
  monogram?: string;
  color?: AccentTone;
  url: string;
}

export interface SyllabusModuleDTO {
  id: string;
  orderIndex: number;
  code: string;
  title: string;
  concepts: string;
  completed: boolean;
  notes: string;
}

export interface SkillPhaseDTO {
  id: string;
  phaseKey: string;
  orderIndex: number;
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
  modules: SyllabusModuleDTO[];
}

export interface CourseVerdict {
  coverage: string;
  depth: string;
  style: string;
}

export interface CourseOptionDTO {
  id: string;
  courseKey: string;
  orderIndex: number;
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
}

export interface HeatmapTopicRow {
  topic: string;
  coverage: Record<string, CoverageLevel>;
}

export interface LearningResourceDTO {
  id: string;
  orderIndex: number;
  category: ResourceCategory;
  title: string;
  provider: string;
  cost: string;
  phase: string;
  purposeFit: string;
  color: AccentTone;
  monogram?: string;
  visualMotif?: string;
  desc: string;
  url: string;
  chaptersSummary?: string[];
}

export interface DecisionMatrixRow {
  requirement: string;
  recommendation: string;
  url: string;
}

export interface ScheduleBlock {
  period: string;
  primary: string;
  parallel: string;
}

export interface RoutineSlice {
  id: string;
  label: string;
  pct: number;
  color: AccentTone;
  note: string;
}

export interface GuardrailProtocol {
  tag: string;
  title: string;
  body: string;
}

export interface ChatActionPayload {
  switchedPurpose?: LearningPurposeId;
  completedModules?: Array<{ id: string; code: string; title: string }>;
  addedResource?: { title: string; category: ResourceCategory; provider: string };
  generatedSkill?: { id: string; slug: string; title: string };
  recommendedCourseKey?: string;
}

export interface ChatMessageDTO {
  id: string;
  blueprintId: string;
  role: "USER" | "ASSISTANT";
  content: string;
  actions: ChatActionPayload | null;
  createdAt: string;
}

export interface SkillBlueprintDTO {
  id: string;
  slug: string;
  title: string;
  domain: string;
  subtitle: string;
  timeline: string;
  experienceLevel: string;
  selectedPurpose: LearningPurposeId;
  dailyHours: number;
  isCustom: boolean;
  generationMode: string;
  sequencePhilosophy: {
    formula: string;
    rationale: string;
  };
  purposeTriads: Record<LearningPurposeId, PurposeTriad>;
  knowledgeMap: KnowledgeMapData;
  progressionFlow: ProgressionFlowData;
  phases: SkillPhaseDTO[];
  courses: CourseOptionDTO[];
  heatmapTopics: HeatmapTopicRow[];
  resources: LearningResourceDTO[];
  decisionMatrix: DecisionMatrixRow[];
  schedule30Days: ScheduleBlock[];
  dailyRoutine: RoutineSlice[];
  guardrails: GuardrailProtocol[];
  chatMessages: ChatMessageDTO[];
}

export interface SkillPhasePreview {
  id: string;
  phaseKey: string;
  title: string;
  color: AccentTone;
  done: number;
  total: number;
}

export interface SkillSummaryDTO {
  id: string;
  slug: string;
  title: string;
  domain: string;
  timeline: string;
  selectedPurpose: LearningPurposeId;
  isCustom: boolean;
  generationMode: string;
  phaseCount: number;
  moduleCount: number;
  completedModuleCount: number;
  courseCount: number;
  resourceCount: number;
  phases: SkillPhasePreview[];
}

export const TONE_CLASSES: Record<
  AccentTone,
  {
    badge: string;
    dot: string;
    border: string;
    softBg: string;
    text: string;
    hex: string;
  }
> = {
  slate: {
    badge: "bg-[#f1f2f5] text-[#3f3f46] border-[#e4e4e7]",
    dot: "bg-[#52525b]",
    border: "border-[#d4d4d8]",
    softBg: "bg-[#f7f7f8]",
    text: "text-[#3f3f46]",
    hex: "#52525b",
  },
  cobalt: {
    badge: "bg-[#104bff]/[0.08] text-[#104bff] border-[#104bff]/20",
    dot: "bg-[#104bff]",
    border: "border-[#104bff]/30",
    softBg: "bg-[#104bff]/[0.04]",
    text: "text-[#104bff]",
    hex: "#104bff",
  },
  teal: {
    badge: "bg-[#0d9488]/[0.09] text-[#0f766e] border-[#0d9488]/20",
    dot: "bg-[#0d9488]",
    border: "border-[#0d9488]/30",
    softBg: "bg-[#0d9488]/[0.04]",
    text: "text-[#0f766e]",
    hex: "#0d9488",
  },
  emerald: {
    badge: "bg-[#1f9e68]/[0.1] text-[#16794a] border-[#1f9e68]/20",
    dot: "bg-[#1f9e68]",
    border: "border-[#1f9e68]/30",
    softBg: "bg-[#1f9e68]/[0.04]",
    text: "text-[#16794a]",
    hex: "#1f9e68",
  },
  violet: {
    badge: "bg-[#6a4cf5]/[0.09] text-[#6a4cf5] border-[#6a4cf5]/20",
    dot: "bg-[#6a4cf5]",
    border: "border-[#6a4cf5]/30",
    softBg: "bg-[#6a4cf5]/[0.04]",
    text: "text-[#6a4cf5]",
    hex: "#6a4cf5",
  },
  amber: {
    badge: "bg-[#d97706]/[0.1] text-[#b45309] border-[#d97706]/20",
    dot: "bg-[#d97706]",
    border: "border-[#d97706]/30",
    softBg: "bg-[#d97706]/[0.04]",
    text: "text-[#b45309]",
    hex: "#d97706",
  },
  rose: {
    badge: "bg-[#e11d48]/[0.09] text-[#be123c] border-[#e11d48]/20",
    dot: "bg-[#e11d48]",
    border: "border-[#e11d48]/30",
    softBg: "bg-[#e11d48]/[0.04]",
    text: "text-[#be123c]",
    hex: "#e11d48",
  },
};
