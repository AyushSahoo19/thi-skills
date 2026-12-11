"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cpu,
  Crown,
  Home,
  Layers,
  LogIn,
  LogOut,
  MessageSquareText,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Workflow,
  X,
} from "lucide-react";
import { BrandMark, PurposeIcon } from "@/components/ui/BrandMark";
import { AuthModal } from "@/components/auth/AuthModal";
import { BillingModal } from "@/components/billing/BillingModal";
import { createClient } from "@/lib/supabase/client";
import type { AuthenticatedUserSummary } from "@/lib/supabase/server";
import type { BillingSummaryDTO } from "@/lib/billing";
import { VisualMapSection } from "@/components/workspace/VisualMapSection";
import { TransformerFlowExplainer } from "@/components/workspace/TransformerFlowExplainer";
import { CourseCompareSection } from "@/components/workspace/CourseCompareSection";
import { ResourcesEcosystemSection } from "@/components/workspace/ResourcesEcosystemSection";
import { GuidanceSection } from "@/components/workspace/GuidanceSection";
import { AiCopilotPanel } from "@/components/workspace/AiCopilotPanel";
import {
  ArchitectureDbSection,
  type RuntimeStats,
} from "@/components/workspace/ArchitectureDbSection";
import { GenerateSkillModal } from "@/components/workspace/GenerateSkillModal";
import {
  computeBlueprintProgress,
  getPurposeMeta,
  rankCoursesForPurpose,
} from "@/lib/recommendation-engine";
import {
  LEARNING_PURPOSES,
  TONE_CLASSES,
  type AccentTone,
  type LearningPurposeId,
  type ResourceCategory,
  type SkillBlueprintDTO,
  type SkillSummaryDTO,
} from "@/lib/types";
import { cn } from "@/lib/utils";

export type WorkspaceTab =
  | "visual-map"
  | "flow-explainer"
  | "course-engine"
  | "resources"
  | "guidance"
  | "ai-chat"
  | "architecture";

const WORKSPACE_TABS: Array<{
  id: WorkspaceTab;
  label: string;
  icon: typeof Layers;
}> = [
  { id: "visual-map", label: "Visual Blueprint", icon: Layers },
  { id: "flow-explainer", label: "Flow Explainer", icon: Workflow },
  { id: "course-engine", label: "Course Engine", icon: Scale },
  { id: "resources", label: "Resources", icon: BookOpen },
  { id: "guidance", label: "Guidance", icon: CalendarClock },
  { id: "ai-chat", label: "AI Copilot", icon: MessageSquareText },
  { id: "architecture", label: "System", icon: Cpu },
];

export function SkillAtlasStudio({
  initialBlueprint,
  initialSkills,
  initialRuntimeStats,
  initialTab = "visual-map",
  initialPhaseKey = null,
  initialUser = null,
  initialBilling = null,
  initialOpenBilling = false,
}: {
  initialBlueprint: SkillBlueprintDTO;
  initialSkills: SkillSummaryDTO[];
  initialRuntimeStats: RuntimeStats;
  initialTab?: WorkspaceTab;
  initialPhaseKey?: string | null;
  initialUser?: AuthenticatedUserSummary | null;
  initialBilling?: BillingSummaryDTO | null;
  initialOpenBilling?: boolean;
}) {
  const router = useRouter();
  const [currentUser, setCurrentUser] =
    useState<AuthenticatedUserSummary | null>(initialUser);
  const [billing, setBilling] = useState<BillingSummaryDTO | null>(
    initialBilling
  );
  const [billingModalOpen, setBillingModalOpen] = useState<boolean>(
    Boolean(initialOpenBilling && initialUser)
  );
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authReason, setAuthReason] = useState<string | null>(null);
  const [openGenAfterAuth, setOpenGenAfterAuth] = useState(false);
  const [workspaceNotice, setWorkspaceNotice] = useState<string | null>(null);

  const [blueprint, setBlueprint] =
    useState<SkillBlueprintDTO>(initialBlueprint);
  const [skills, setSkills] = useState<SkillSummaryDTO[]>(initialSkills);
  const [runtimeStats, setRuntimeStats] =
    useState<RuntimeStats>(initialRuntimeStats);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>(initialTab);
  const [focusedPhaseKey, setFocusedPhaseKey] = useState<string | null>(
    initialPhaseKey
  );
  const [focusedLayerNum, setFocusedLayerNum] = useState<number | null>(null);
  const [focusedCourseKey, setFocusedCourseKey] = useState<string | null>(null);
  const [courseFocusTarget, setCourseFocusTarget] = useState<
    "syllabus" | "matrix" | null
  >(null);
  const [focusedResource, setFocusedResource] = useState<{
    id: string;
    category: ResourceCategory;
  } | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [skillSearch, setSkillSearch] = useState("");
  const [expandedSidebarSkillIds, setExpandedSidebarSkillIds] = useState<
    Record<string, boolean>
  >({ [initialBlueprint.id]: true });

  const [chatDrawerOpen, setChatDrawerOpen] = useState(false);
  const [draftChatPrompt, setDraftChatPrompt] = useState<string | null>(null);
  const [generateModalOpen, setGenerateModalOpen] = useState(false);
  const [isLoadingSkill, setIsLoadingSkill] = useState(false);

  const progress = useMemo(
    () => computeBlueprintProgress(blueprint),
    [blueprint]
  );

  const purposeMeta = getPurposeMeta(blueprint.selectedPurpose);

  const topCourse = useMemo(() => {
    const ranked = rankCoursesForPurpose(
      blueprint.courses,
      blueprint.selectedPurpose,
      blueprint.heatmapTopics
    );
    return ranked[0];
  }, [blueprint.courses, blueprint.selectedPurpose, blueprint.heatmapTopics]);

  const filteredSidebarSkills = useMemo(() => {
    const q = skillSearch.trim().toLowerCase();
    if (!q) return skills;
    return skills.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.domain.toLowerCase().includes(q) ||
        s.phases.some((p) => p.title.toLowerCase().includes(q))
    );
  }, [skills, skillSearch]);

  async function refreshRuntimeStats() {
    const res = await fetch("/api/skills", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setSkills(data.skills);
      setRuntimeStats({ runtime: data.runtime, dbStats: data.dbStats });
      if (data.user !== undefined) {
        setCurrentUser(data.user);
      }
      if (data.billing !== undefined) {
        setBilling(data.billing);
      }
    }
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    setCurrentUser(null);
    setBilling(null);
    setBillingModalOpen(false);
    setWorkspaceNotice("Signed out. Browsing flagship roadmaps in guest mode.");
    await refreshRuntimeStats();
    router.refresh();
  }

  function handleOpenGenerateModal() {
    if (!currentUser) {
      setOpenGenAfterAuth(true);
      setAuthReason(
        "Sign in to generate custom AI skill blueprints and save them privately to your Supabase workspace."
      );
      setAuthModalOpen(true);
      return;
    }
    setGenerateModalOpen(true);
  }

  async function selectSkill(
    skillId: string,
    targetPhaseKey?: string | null
  ) {
    setExpandedSidebarSkillIds((prev) => ({ ...prev, [skillId]: true }));

    if (skillId === blueprint.id) {
      if (targetPhaseKey) {
        setFocusedPhaseKey(targetPhaseKey);
        setActiveTab("visual-map");
      }
      return;
    }

    setIsLoadingSkill(true);
    try {
      const res = await fetch(`/api/skills/${encodeURIComponent(skillId)}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setBlueprint(data.blueprint);
        if (targetPhaseKey) {
          setFocusedPhaseKey(targetPhaseKey);
          setActiveTab("visual-map");
        } else {
          setFocusedPhaseKey(null);
        }
      }
    } finally {
      setIsLoadingSkill(false);
    }
  }

  async function handleSelectPurpose(purposeId: LearningPurposeId) {
    setBlueprint((prev) => ({ ...prev, selectedPurpose: purposeId }));
    if (!currentUser) {
      setWorkspaceNotice(
        "Previewing purpose filter as guest — sign in to persist your workspace preferences."
      );
      return;
    }
    const res = await fetch(`/api/skills/${encodeURIComponent(blueprint.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ selectedPurpose: purposeId }),
    });
    if (res.ok) {
      const data = await res.json();
      setBlueprint(data.blueprint);
      setSkills((prev) =>
        prev.map((s) =>
          s.id === blueprint.id ? { ...s, selectedPurpose: purposeId } : s
        )
      );
    } else if (res.status === 429) {
      const err = await res.json().catch(() => ({}));
      setWorkspaceNotice(err.error || "Rate limit reached. Please wait a moment.");
    }
  }

  async function handleToggleModule(moduleId: string, nextCompleted: boolean) {
    setBlueprint((prev) => ({
      ...prev,
      phases: prev.phases.map((ph) => ({
        ...ph,
        modules: ph.modules.map((m) =>
          m.id === moduleId ? { ...m, completed: nextCompleted } : m
        ),
      })),
    }));

    if (!currentUser) {
      setWorkspaceNotice(
        "Guest preview mode — sign in to save your topic mastery progress permanently in Supabase."
      );
      return;
    }

    const res = await fetch(`/api/modules/${encodeURIComponent(moduleId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed: nextCompleted }),
    });
    if (res.status === 429) {
      const err = await res.json().catch(() => ({}));
      setWorkspaceNotice(err.error || "Rate limit reached. Please wait a moment.");
      return;
    }
    await refreshRuntimeStats();
  }

  async function handleResetProgress() {
    if (!currentUser) {
      setBlueprint((prev) => ({
        ...prev,
        phases: prev.phases.map((ph) => ({
          ...ph,
          modules: ph.modules.map((m) => ({ ...m, completed: false })),
        })),
      }));
      return;
    }
    const res = await fetch(`/api/skills/${encodeURIComponent(blueprint.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resetProgress: true }),
    });
    if (res.ok) {
      const data = await res.json();
      setBlueprint(data.blueprint);
      await refreshRuntimeStats();
    }
  }

  async function handleChangeDailyHours(hours: number) {
    setBlueprint((prev) => ({ ...prev, dailyHours: hours }));
    if (!currentUser) {
      setWorkspaceNotice(
        "Guest preview mode — sign in to save your daily study schedule."
      );
      return;
    }
    await fetch(`/api/skills/${encodeURIComponent(blueprint.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dailyHours: hours }),
    });
  }

  async function handleDeleteCustomSkill() {
    if (!blueprint.isCustom) return;
    const res = await fetch(`/api/skills/${encodeURIComponent(blueprint.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const remaining = skills.filter((s) => s.id !== blueprint.id);
      setSkills(remaining);
      if (remaining[0]) {
        await selectSkill(remaining[0].id);
      }
      await refreshRuntimeStats();
    }
  }

  function handleAskAiAboutPhase(phaseIndex: number, phaseTitle: string) {
    setDraftChatPrompt(
      `Walk me through Phase ${phaseIndex} (${phaseTitle}): what should I focus on first, why does it belong here, and which course/book covers it best?`
    );
    setChatDrawerOpen(true);
  }

  return (
    <div className="min-h-screen bg-[#eeeff1] p-2 sm:p-2.5">
      {/* ================================================================= */}
      {/* ULTRA-CLEAN TOP STUDIO BAR                                        */}
      {/* ================================================================= */}
      <header className="studio-panel sticky top-2 z-30 mb-2.5 flex items-center justify-between gap-2 px-2.5 py-2 sm:gap-3 sm:px-3.5">
        <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
          {/* Desktop Sidebar Toggle */}
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e4e4e7] bg-white text-[#52525b] transition hover:bg-[#f4f4f6] lg:inline-flex"
            title={
              sidebarOpen ? "Collapse skills sidebar" : "Expand skills sidebar"
            }
          >
            {sidebarOpen ? (
              <PanelLeftClose className="h-4 w-4" strokeWidth={1.7} />
            ) : (
              <PanelLeftOpen className="h-4 w-4" strokeWidth={1.7} />
            )}
          </button>

          {/* Mobile & Tablet Slide-Over Skills/Phases Drawer Toggle */}
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e4e4e7] bg-white text-[#52525b] transition hover:bg-[#f4f4f6] lg:hidden"
            title="Open skills & phases menu"
            aria-label="Open skills & phases menu"
          >
            <PanelLeftOpen className="h-4 w-4" strokeWidth={1.7} />
          </button>

          <Link
            href="/"
            className="group flex min-w-0 items-center gap-2 rounded-lg pr-1 transition hover:opacity-85"
            title="Back to THI Skills Home"
          >
            <BrandMark className="h-7 w-7 shrink-0" />
            <div className="min-w-0 leading-tight">
              <div className="truncate text-[13.5px] font-semibold tracking-[-0.02em] text-[#09090b] group-hover:text-[#104bff]">
                THI Skills
              </div>
              <div className="hidden truncate font-mono text-[9.5px] uppercase tracking-wider text-[#71717a] sm:block">
                Skill &amp; Course Recommendation OS
              </div>
            </div>
          </Link>

          <Link
            href="/"
            className="hidden h-7 items-center gap-1 rounded-[8px] border border-[#e4e4e7] bg-[#f8f9fa] px-2.5 text-[11.5px] font-medium text-[#52525b] transition hover:bg-white hover:text-[#18181b] md:inline-flex"
          >
            <Home className="h-3.5 w-3.5" strokeWidth={1.7} />
            Home
          </Link>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("visual-map")}
            className="hidden items-center gap-1.5 rounded-[9px] border border-[#e4e4e7] bg-[#f8f9fa] px-2.5 py-1.5 text-[11.5px] font-medium text-[#18181b] transition hover:bg-white sm:inline-flex"
            title="Live syllabus mastery progress"
          >
            <CheckCircle2
              className={cn(
                "h-3.5 w-3.5",
                progress.overallPct === 100
                  ? "text-[#1f9e68]"
                  : "text-[#104bff]"
              )}
              strokeWidth={1.8}
            />
            <span className="font-mono text-[11px]">
              {progress.completedModules}/{progress.totalModules} ·{" "}
              {progress.overallPct}%
            </span>
          </button>

          {currentUser && billing && (
            <button
              type="button"
              onClick={() => setBillingModalOpen(true)}
              className={cn(
                "hidden items-center gap-1.5 rounded-[9px] border px-2.5 py-1.5 font-mono text-[11px] font-medium transition md:inline-flex",
                billing.planTier === "yearly_career"
                  ? "border-[#104bff]/35 bg-[#f5f8ff] text-[#104bff]"
                  : billing.planTier === "pro_monthly"
                    ? "border-[#1f9e68]/35 bg-[#f2fbf7] text-[#16794a]"
                    : "border-[#e4e4e7] bg-white text-[#3f3f46] hover:border-[#104bff]/40 hover:text-[#104bff]"
              )}
              title="Manage subscription & AI skill map quota"
            >
              <Crown className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
              <span>
                {billing.skillMapsLimit === null
                  ? `${billing.planName.split(" ")[0]} · ∞`
                  : `${billing.planName.split(" ")[0]} · ${billing.skillMapsUsed}/${billing.skillMapsLimit}`}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={handleOpenGenerateModal}
            className="inline-flex h-8 items-center gap-1 rounded-[9px] bg-[#104bff] px-2.5 text-[12px] font-medium text-white shadow-[0_1px_3px_rgba(16,75,255,0.3)] transition hover:bg-[#0a3ee0] sm:px-3"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            <span className="sm:hidden">New</span>
            <span className="hidden sm:inline">Map Any Skill</span>
          </button>

          <button
            type="button"
            onClick={() => setChatDrawerOpen((v) => !v)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-[9px] border px-2.5 text-[12px] font-medium transition sm:px-3",
              chatDrawerOpen
                ? "border-[#6a4cf5] bg-[#6a4cf5] text-white"
                : "border-[#e4e4e7] bg-white text-[#18181b] hover:border-[#6a4cf5]/50 hover:text-[#6a4cf5]"
            )}
            aria-label="Toggle AI Copilot"
          >
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.8} />
            <span className="hidden sm:inline">AI Copilot</span>
          </button>

          {currentUser ? (
            <div className="hidden items-center gap-1.5 rounded-[9px] border border-[#e4e4e7] bg-[#f8f9fa] pl-2 pr-1.5 py-1 md:flex">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#104bff] font-mono text-[10px] font-semibold text-white">
                {(currentUser.displayName[0] || "U").toUpperCase()}
              </span>
              <span className="max-w-[110px] truncate text-[11.5px] font-medium text-[#18181b]">
                {currentUser.displayName}
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[#71717a] transition hover:bg-white hover:text-[#18181b]"
                title="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.7} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setOpenGenAfterAuth(false);
                setAuthReason(
                  "Sign in to sync mastery progress, personal study preferences, and private AI roadmaps across devices."
                );
                setAuthModalOpen(true);
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-[9px] border border-[#e4e4e7] bg-white px-2.5 text-[12px] font-medium text-[#18181b] transition hover:border-[#104bff] hover:text-[#104bff]"
            >
              <LogIn className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span className="hidden sm:inline">Sign In</span>
            </button>
          )}
        </div>
      </header>

      {/* ================================================================= */}
      {/* 2-COLUMN WORKSPACE: LEFT = SKILLS & PHASES | MIDDLE = CONTENT     */}
      {/* ================================================================= */}
      <div className="flex gap-2.5">
        {/* LEFT SIDEBAR: PURELY SKILLS & THEIR RELATED PHASES */}
        {sidebarOpen && (
          <aside className="studio-panel hidden w-[280px] shrink-0 flex-col justify-between self-start p-3 lg:flex lg:sticky lg:top-[64px] lg:max-h-[calc(100vh-76px)]">
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="flex items-center justify-between px-1.5 pb-2.5">
                <div>
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#71717a]">
                    SKILLS &amp; PHASES
                  </div>
                  <div className="text-[11.5px] text-[#5f5f68]">
                    {skills.length} skill roadmaps in DB
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleOpenGenerateModal}
                  className="inline-flex h-7 items-center gap-1 rounded-[8px] border border-[#e4e4e7] bg-white px-2 text-[11px] font-medium text-[#18181b] transition hover:border-[#104bff] hover:text-[#104bff]"
                >
                  <Plus className="h-3 w-3" strokeWidth={2} />
                  New
                </button>
              </div>

              <div className="relative mb-2.5">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8c8c96]"
                  strokeWidth={1.7}
                />
                <input
                  type="text"
                  value={skillSearch}
                  onChange={(e) => setSkillSearch(e.target.value)}
                  placeholder="Filter skills or phases..."
                  className="h-8 w-full rounded-[9px] border border-[#e6e7ec] bg-[#f8f9fb] pl-8 pr-2.5 text-[12px] text-[#18181b] placeholder:text-[#8c8c96] focus:border-[#104bff] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto pr-0.5">
                {filteredSidebarSkills.map((skill) => {
                  const isActiveSkill = skill.id === blueprint.id;
                  const isExpanded = Boolean(expandedSidebarSkillIds[skill.id]);
                  const pct =
                    skill.moduleCount === 0
                      ? 0
                      : Math.round(
                          (skill.completedModuleCount / skill.moduleCount) * 100
                        );

                  const livePhases = isActiveSkill
                    ? blueprint.phases.map((p) => {
                        const prog = progress.phaseProgress[p.id];
                        return {
                          id: p.id,
                          phaseKey: p.phaseKey,
                          title: p.title,
                          color: p.color,
                          done: prog?.done ?? 0,
                          total: prog?.total ?? p.modules.length,
                        };
                      })
                    : skill.phases;

                  return (
                    <div
                      key={skill.id}
                      className={cn(
                        "rounded-[12px] border transition-all",
                        isActiveSkill
                          ? "border-[#104bff]/35 bg-[#fafcff] shadow-[0_1px_4px_rgba(16,75,255,0.06)]"
                          : "border-[#eceef2] bg-white hover:border-[#d4d4d8]"
                      )}
                    >
                      <div className="flex items-start gap-1.5 p-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedSidebarSkillIds((prev) => ({
                              ...prev,
                              [skill.id]: !prev[skill.id],
                            }))
                          }
                          className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[#71717a] hover:bg-[#eceef2] hover:text-[#18181b]"
                          aria-label={
                            isExpanded
                              ? `Collapse phases for ${skill.title}`
                              : `Expand phases for ${skill.title}`
                          }
                        >
                          {isExpanded ? (
                            <ChevronDown className="h-3.5 w-3.5" strokeWidth={2} />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => selectSkill(skill.id)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span
                              className={cn(
                                "truncate text-[12.5px] font-semibold leading-snug",
                                isActiveSkill
                                  ? "text-[#104bff]"
                                  : "text-[#18181b]"
                              )}
                            >
                              {skill.title}
                            </span>
                            {skill.isCustom && (
                              <span className="shrink-0 rounded bg-[#6a4cf5]/10 px-1 py-0.5 font-mono text-[8.5px] font-semibold uppercase text-[#6a4cf5]">
                                AI
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex items-center justify-between font-mono text-[10px] text-[#71717a]">
                            <span>{skill.phaseCount} phases</span>
                            <span>
                              {isActiveSkill
                                ? `${progress.overallPct}%`
                                : `${pct}%`}
                            </span>
                          </div>
                          <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[#eceef2]">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${isActiveSkill ? progress.overallPct : pct}%`,
                                backgroundColor: isActiveSkill
                                  ? "#104bff"
                                  : "#71717a",
                              }}
                            />
                          </div>
                        </button>
                      </div>

                      {isExpanded && livePhases.length > 0 && (
                        <div className="border-t border-[#f0f0f3] px-2.5 py-2">
                          <div className="ml-2 space-y-0.5 border-l border-[#e4e4e7] pl-2.5">
                            {livePhases.map((ph, idx) => {
                              const tone =
                                TONE_CLASSES[ph.color as AccentTone] ??
                                TONE_CLASSES.cobalt;
                              const isComplete =
                                ph.total > 0 && ph.done === ph.total;
                              const isFocusedPhase =
                                isActiveSkill &&
                                activeTab === "visual-map" &&
                                focusedPhaseKey === ph.phaseKey;

                              return (
                                <button
                                  key={ph.id}
                                  type="button"
                                  onClick={() =>
                                    selectSkill(skill.id, ph.phaseKey)
                                  }
                                  className={cn(
                                    "group flex w-full items-center justify-between gap-2 rounded-[7px] px-2 py-1 text-left transition",
                                    isFocusedPhase
                                      ? "bg-[#104bff]/[0.09] text-[#104bff]"
                                      : "text-[#3f3f46] hover:bg-[#f1f2f5]"
                                  )}
                                >
                                  <div className="flex min-w-0 items-center gap-1.5">
                                    <span
                                      className={cn(
                                        "h-1.5 w-1.5 shrink-0 rounded-full",
                                        isComplete ? "bg-[#1f9e68]" : tone.dot
                                      )}
                                    />
                                    <span className="truncate text-[11.5px] font-medium">
                                      0{idx + 1}. {ph.title}
                                    </span>
                                  </div>
                                  <span className="shrink-0 font-mono text-[9.5px] text-[#71717a]">
                                    {ph.done}/{ph.total}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-3 space-y-2">
              <div className="rounded-[10px] border border-[#eceef2] bg-[#f8f9fa] px-3 py-2">
                <div className="flex items-center justify-between font-mono text-[9.5px] text-[#71717a]">
                  <span>SUPABASE POSTGRES</span>
                  <span className="font-medium text-[#1f9e68]">
                    {currentUser ? "RLS SYNCED" : "GUEST"}
                  </span>
                </div>
                <div className="mt-0.5 font-mono text-[10.5px] text-[#3f3f46]">
                  {runtimeStats.dbStats.phases} phases ·{" "}
                  {runtimeStats.dbStats.modules} topics ·{" "}
                  {runtimeStats.dbStats.courses} courses
                </div>
              </div>
              {currentUser && billing && (
                <button
                  type="button"
                  onClick={() => setBillingModalOpen(true)}
                  className="flex w-full items-center justify-between gap-2 rounded-[10px] border border-[#104bff]/20 bg-[#f5f8ff] px-3 py-2 text-left transition hover:border-[#104bff]/45"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#104bff]">
                      <Crown className="h-3 w-3" />
                      {billing.planName}
                    </div>
                    <div className="mt-0.5 font-mono text-[10.5px] text-[#3f3f46]">
                      {billing.skillMapsLimit === null
                        ? "Unlimited AI skill maps"
                        : `${billing.skillMapsUsed}/${billing.skillMapsLimit} maps used`}
                    </div>
                  </div>
                  <span className="shrink-0 rounded-md bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#104bff] shadow-2xs">
                    {billing.planTier === "free" ? "Upgrade" : "Billing"}
                  </span>
                </button>
              )}
              {currentUser ? (
                <div className="flex items-center justify-between gap-2 rounded-[10px] border border-[#e4e4e7] bg-white px-2.5 py-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#104bff]/10 font-mono text-[10.5px] font-semibold text-[#104bff]">
                      {(currentUser.displayName[0] || "U").toUpperCase()}
                    </span>
                    <div className="min-w-0 leading-tight">
                      <div className="truncate text-[11.5px] font-semibold text-[#18181b]">
                        {currentUser.displayName}
                      </div>
                      <div className="truncate text-[10px] text-[#71717a]">
                        {currentUser.email}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#71717a] transition hover:bg-[#f4f4f6] hover:text-[#18181b]"
                    title="Sign out"
                  >
                    <LogOut className="h-3.5 w-3.5" strokeWidth={1.7} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setOpenGenAfterAuth(false);
                    setAuthReason(
                      "Create a free workspace to save mastery progress, custom AI blueprints, and private AI Copilot chats."
                    );
                    setAuthModalOpen(true);
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-[10px] border border-[#104bff]/25 bg-[#f5f8ff] px-3 py-2 text-[11.5px] font-medium text-[#104bff] transition hover:bg-[#e9efff]"
                >
                  <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.8} />
                  <span>Sign in to save workspace</span>
                </button>
              )}
            </div>
          </aside>
        )}

        {/* =============================================================== */}
        {/* MIDDLE SECTION: DOMAIN NAME AT TOP -> ONE UNIFIED FILTER LINE   */}
        {/* =============================================================== */}
        <main className="min-w-0 flex-1 space-y-2.5">
          {workspaceNotice && (
            <div className="studio-panel flex flex-wrap items-center justify-between gap-2 border-[#104bff]/25 bg-[#f5f8ff] px-4 py-2 text-[12px] text-[#1e3a8a]">
              <div className="flex items-center gap-2">
                <ShieldCheck
                  className="h-4 w-4 shrink-0 text-[#104bff]"
                  strokeWidth={1.8}
                />
                <span>{workspaceNotice}</span>
              </div>
              <div className="flex items-center gap-2">
                {!currentUser && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpenGenAfterAuth(false);
                      setAuthReason(
                        "Sign in to save your mastery checkboxes, purpose preferences, and custom AI roadmaps permanently."
                      );
                      setAuthModalOpen(true);
                    }}
                    className="rounded-[7px] bg-[#104bff] px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-[#0a3ee0]"
                  >
                    Sign In
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setWorkspaceNotice(null)}
                  className="text-[11px] font-medium text-[#52525b] hover:text-[#18181b]"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}
          {/* Mobile & Tablet Quick Skill + Drawer Trigger */}
          <div className="studio-panel flex items-center gap-2 p-2 sm:p-2.5 lg:hidden">
            <select
              aria-label="Select skill"
              value={blueprint.id}
              onChange={(e) => selectSkill(e.target.value)}
              className="h-9 min-w-0 flex-1 rounded-[9px] border border-[#e4e4e7] bg-[#f8f9fa] px-2.5 text-[12.5px] font-medium text-[#18181b]"
            >
              {skills.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} ({s.phaseCount} phases)
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[9px] border border-[#e4e4e7] bg-white px-3 text-[12px] font-medium text-[#18181b] transition hover:border-[#104bff] hover:text-[#104bff]"
            >
              <Layers className="h-3.5 w-3.5 text-[#104bff]" strokeWidth={1.8} />
              <span>Phases</span>
            </button>
          </div>

          {/* UNIFIED MIDDLE TOP HEADER CARD: DOMAIN NAME ON TOP + SINGLE HORIZONTAL FILTER BAR BELOW */}
          <section className="studio-panel overflow-hidden">
            {/* Row 1: Domain & Skill Name at the Very Top */}
            <div className="flex flex-col justify-between gap-3 px-3.5 py-3.5 sm:px-5 sm:py-4 lg:flex-row lg:items-center">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#104bff]">
                    {blueprint.domain}
                  </span>
                  <span className="text-[#d4d4d8]">·</span>
                  <span className="font-mono text-[10.5px] text-[#71717a]">
                    {blueprint.phases.length} Phases · {progress.totalModules}{" "}
                    Topics · {blueprint.courses.length} Courses ·{" "}
                    {blueprint.timeline}
                  </span>
                  {blueprint.isCustom && (
                    <button
                      type="button"
                      onClick={handleDeleteCustomSkill}
                      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] text-[#c2372b] hover:bg-[#fbebe8]"
                    >
                      <Trash2 className="h-3 w-3" /> Delete
                    </button>
                  )}
                </div>
                <h1 className="mt-1 text-[20px] font-semibold leading-tight tracking-[-0.03em] text-[#09090b] sm:text-[25px]">
                  {blueprint.title}
                </h1>
                <p className="mt-1 max-w-3xl text-[12.5px] leading-relaxed text-[#5f5f68]">
                  {blueprint.subtitle}
                </p>
              </div>

              {topCourse && (
                <button
                  type="button"
                  onClick={() => setActiveTab("course-engine")}
                  className="group flex w-full shrink-0 items-center gap-2.5 self-start rounded-[11px] border border-[#104bff]/20 bg-[#fafcff] px-3 py-2 text-left transition hover:border-[#104bff] sm:w-auto sm:px-3.5 lg:self-center"
                >
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#104bff]/[0.1] text-[#104bff]">
                    <Award className="h-4 w-4" strokeWidth={1.8} />
                  </span>
                  <div className="min-w-0">
                    <div className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#71717a]">
                      #1 Pick · {purposeMeta.shortLabel}
                    </div>
                    <div className="truncate text-[12.5px] font-semibold text-[#18181b] group-hover:text-[#104bff]">
                      {topCourse.course.shortTitle}{" "}
                      <span className="font-mono text-[#104bff]">
                        {topCourse.compositeScore}/100
                      </span>
                    </div>
                  </div>
                </button>
              )}
            </div>

            {/* Row 2: ONE SINGLE COMPACT HORIZONTAL FILTER & NAVIGATION LINE */}
            <div className="border-t border-[#eceef2] bg-[#fafbfc] px-3 py-2 sm:px-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                {/* Merged Primary Section Tabs */}
                <nav
                  aria-label="Unified workspace navigation"
                  className="no-scrollbar flex items-center gap-0.5 overflow-x-auto pb-0.5 sm:pb-0"
                >
                  {WORKSPACE_TABS.map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={cn(
                          "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[8px] border px-2.5 py-1.5 text-[11.5px] font-medium transition-all sm:px-2",
                          active
                            ? "border-[#104bff]/30 bg-white font-semibold text-[#104bff] shadow-[0_1px_2px_rgba(16,75,255,0.08)]"
                            : "border-transparent text-[#52525b] hover:bg-white/70 hover:text-[#18181b]"
                        )}
                      >
                        <Icon
                          className={cn(
                            "h-3.5 w-3.5 shrink-0",
                            active ? "text-[#104bff]" : "text-[#71717a]"
                          )}
                          strokeWidth={1.8}
                        />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </nav>

                {/* Compact Inline Learning Purpose Filter */}
                <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#eceef2] pt-2 sm:justify-end sm:border-l sm:border-t-0 sm:border-[#e4e4e7] sm:pl-2 sm:pt-0">
                  <div className="flex items-center gap-1.5">
                    <PurposeIcon
                      icon={purposeMeta.icon}
                      className="h-3.5 w-3.5 shrink-0 text-[#104bff]"
                    />
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#71717a] sm:hidden">
                      Learning Purpose
                    </span>
                  </div>
                  <select
                    aria-label="Select learning purpose"
                    value={blueprint.selectedPurpose}
                    onChange={(e) =>
                      handleSelectPurpose(e.target.value as LearningPurposeId)
                    }
                    className="h-8 rounded-[8px] border border-[#104bff]/30 bg-white px-2 text-[11.5px] font-semibold text-[#104bff] outline-none transition hover:border-[#104bff]"
                  >
                    {LEARNING_PURPOSES.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.shortLabel}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </section>

          {/* MAIN CONTENT BODY CARD */}
          <div className="studio-panel p-3 sm:p-4 md:p-5">
            {isLoadingSkill ? (
              <div className="flex h-64 items-center justify-center text-[13px] text-[#71717a]">
                Loading skill roadmap from phased database…
              </div>
            ) : (
              <>
                {activeTab === "visual-map" && (
                  <VisualMapSection
                    blueprint={blueprint}
                    focusedPhaseKey={focusedPhaseKey}
                    focusedLayerNum={focusedLayerNum}
                    onToggleModule={handleToggleModule}
                    onResetProgress={handleResetProgress}
                    onAskAiAboutPhase={handleAskAiAboutPhase}
                    onOpenCourseEngine={() => setActiveTab("course-engine")}
                  />
                )}

                {activeTab === "flow-explainer" && (
                  <TransformerFlowExplainer
                    blueprint={blueprint}
                    onJumpToLayer={(layerNum) => {
                      setFocusedPhaseKey(null);
                      setFocusedLayerNum(layerNum);
                      setActiveTab("visual-map");
                    }}
                    onJumpToPhase={(phaseKey) => {
                      setFocusedLayerNum(null);
                      setFocusedPhaseKey(phaseKey);
                      setActiveTab("visual-map");
                    }}
                    onJumpToCourse={(courseKey) => {
                      setFocusedCourseKey(courseKey);
                      setCourseFocusTarget("syllabus");
                      setActiveTab("course-engine");
                    }}
                    onJumpToCategory={(purposeId) => {
                      handleSelectPurpose(purposeId);
                      setFocusedCourseKey(null);
                      setCourseFocusTarget("matrix");
                      setActiveTab("course-engine");
                    }}
                    onJumpToResource={(resourceId, category) => {
                      setFocusedResource({ id: resourceId, category });
                      setActiveTab("resources");
                    }}
                  />
                )}

                {activeTab === "course-engine" && (
                  <CourseCompareSection
                    blueprint={blueprint}
                    focusedCourseKey={focusedCourseKey}
                    focusTarget={courseFocusTarget}
                  />
                )}

                {activeTab === "resources" && (
                  <ResourcesEcosystemSection
                    blueprint={blueprint}
                    focusedResourceId={focusedResource?.id ?? null}
                    focusedCategory={focusedResource?.category ?? null}
                  />
                )}

                {activeTab === "guidance" && (
                  <GuidanceSection
                    blueprint={blueprint}
                    onChangeDailyHours={handleChangeDailyHours}
                  />
                )}

                {activeTab === "ai-chat" && (
                  <AiCopilotPanel
                    blueprint={blueprint}
                    initialDraftPrompt={draftChatPrompt}
                    onClearDraftPrompt={() => setDraftChatPrompt(null)}
                    onSyncFromChat={({
                      blueprint: nextBp,
                      skills: nextSkills,
                    }) => {
                      if (nextBp) setBlueprint(nextBp);
                      if (nextSkills) setSkills(nextSkills);
                      refreshRuntimeStats();
                    }}
                    variant="full"
                  />
                )}

                {activeTab === "architecture" && (
                  <ArchitectureDbSection
                    stats={runtimeStats}
                    selectedPurpose={blueprint.selectedPurpose}
                  />
                )}
              </>
            )}
          </div>
        </main>
      </div>

      {/* MOBILE & TABLET SLIDE-OVER SKILLS & PHASES DRAWER */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-[#09090b]/45 backdrop-blur-[2px] lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Skills and phases navigation"
          onClick={() => setMobileSidebarOpen(false)}
        >
          <div
            className="flex h-full w-[min(320px,88vw)] flex-col justify-between bg-white p-3.5 shadow-[0_16px_48px_rgba(9,9,11,0.22)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="flex items-center justify-between border-b border-[#eceef2] pb-2.5">
                <div>
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#71717a]">
                    SKILLS &amp; PHASES
                  </div>
                  <div className="text-[11.5px] text-[#5f5f68]">
                    {skills.length} skill roadmaps
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(false)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e4e4e7] text-[#52525b] hover:bg-[#f4f4f6]"
                  aria-label="Close skills menu"
                >
                  <X className="h-4 w-4" strokeWidth={1.8} />
                </button>
              </div>

              <div className="relative my-2.5">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8c8c96]"
                  strokeWidth={1.7}
                />
                <input
                  type="text"
                  value={skillSearch}
                  onChange={(e) => setSkillSearch(e.target.value)}
                  placeholder="Filter skills or phases..."
                  className="h-8 w-full rounded-[9px] border border-[#e6e7ec] bg-[#f8f9fb] pl-8 pr-2.5 text-[12px] text-[#18181b] placeholder:text-[#8c8c96] focus:border-[#104bff] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto pr-0.5">
                {filteredSidebarSkills.map((skill) => {
                  const isActiveSkill = skill.id === blueprint.id;
                  const livePhases = isActiveSkill
                    ? blueprint.phases.map((p) => {
                        const prog = progress.phaseProgress[p.id];
                        return {
                          id: p.id,
                          phaseKey: p.phaseKey,
                          title: p.title,
                          color: p.color,
                          done: prog?.done ?? 0,
                          total: prog?.total ?? p.modules.length,
                        };
                      })
                    : skill.phases;

                  return (
                    <div
                      key={skill.id}
                      className={cn(
                        "rounded-[12px] border p-2.5",
                        isActiveSkill
                          ? "border-[#104bff]/35 bg-[#fafcff]"
                          : "border-[#eceef2] bg-white"
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          selectSkill(skill.id);
                          setMobileSidebarOpen(false);
                        }}
                        className="w-full text-left"
                      >
                        <div className="font-mono text-[9px] uppercase tracking-wider text-[#104bff]">
                          {skill.domain}
                        </div>
                        <div className="mt-0.5 text-[12.5px] font-semibold text-[#18181b]">
                          {skill.title}
                        </div>
                      </button>
                      <div className="mt-2 space-y-0.5 border-t border-[#f0f0f3] pt-2">
                        {livePhases.map((ph, idx) => (
                          <button
                            key={ph.id}
                            type="button"
                            onClick={() => {
                              selectSkill(skill.id, ph.phaseKey);
                              setMobileSidebarOpen(false);
                            }}
                            className="flex w-full items-center justify-between gap-2 rounded-[7px] px-2 py-1 text-left text-[11.5px] text-[#3f3f46] hover:bg-[#f1f2f5] hover:text-[#104bff]"
                          >
                            <span className="truncate">
                              0{idx + 1}. {ph.title}
                            </span>
                            <span className="shrink-0 font-mono text-[9.5px] text-[#71717a]">
                              {ph.done}/{ph.total}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-3 space-y-2 border-t border-[#eceef2] pt-2.5">
              <div className="flex items-center justify-between text-[11px]">
                <Link
                  href="/"
                  onClick={() => setMobileSidebarOpen(false)}
                  className="inline-flex items-center gap-1 font-medium text-[#52525b] hover:text-[#18181b]"
                >
                  <Home className="h-3.5 w-3.5" />
                  Home Page
                </Link>
                <span className="font-mono text-[10px] text-[#1f9e68]">
                  {currentUser ? "RLS SYNCED" : "GUEST"}
                </span>
              </div>
              {currentUser ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileSidebarOpen(false);
                    handleSignOut();
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-[9px] border border-[#e4e4e7] bg-[#f8f9fa] py-2 text-[12px] font-medium text-[#18181b]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out ({currentUser.displayName})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileSidebarOpen(false);
                    setOpenGenAfterAuth(false);
                    setAuthReason(
                      "Sign in to save mastery progress, study preferences, and custom AI roadmaps permanently."
                    );
                    setAuthModalOpen(true);
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-[9px] bg-[#104bff] py-2 text-[12px] font-medium text-white"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Sign in to save workspace
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SLIDE-OVER CONTEXTUAL AI COPILOT DRAWER */}
      {chatDrawerOpen && activeTab !== "ai-chat" && (
        <div className="fixed inset-2 z-40 overflow-hidden rounded-[16px] border border-[#d4d4d8] bg-white shadow-[0_12px_40px_rgba(9,9,11,0.16)] sm:inset-y-2.5 sm:left-auto sm:right-2.5 sm:w-[440px]">
          <AiCopilotPanel
            blueprint={blueprint}
            initialDraftPrompt={draftChatPrompt}
            onClearDraftPrompt={() => setDraftChatPrompt(null)}
            onSyncFromChat={({
              blueprint: nextBp,
              skills: nextSkills,
              switchedToBlueprintId,
            }) => {
              if (nextBp) setBlueprint(nextBp);
              if (nextSkills) setSkills(nextSkills);
              if (switchedToBlueprintId) {
                setExpandedSidebarSkillIds((prev) => ({
                  ...prev,
                  [switchedToBlueprintId]: true,
                }));
                setActiveTab("visual-map");
              }
              refreshRuntimeStats();
            }}
            variant="drawer"
            onCloseDrawer={() => setChatDrawerOpen(false)}
          />
        </div>
      )}

      {/* UNIVERSAL "MAP ANY SKILL" GENERATOR MODAL */}
      <GenerateSkillModal
        open={generateModalOpen}
        billing={billing}
        onClose={() => setGenerateModalOpen(false)}
        onOpenBilling={() => setBillingModalOpen(true)}
        onCreated={({ blueprint: newBp, skills: nextSkills, billing: nextBilling }) => {
          setBlueprint(newBp);
          setSkills(nextSkills);
          if (nextBilling !== undefined) {
            setBilling(nextBilling);
          }
          setExpandedSidebarSkillIds((prev) => ({
            ...prev,
            [newBp.id]: true,
          }));
          setActiveTab("visual-map");
          setFocusedPhaseKey(null);
          refreshRuntimeStats();
        }}
      />

      {/* RAZORPAY BILLING & PLAN QUOTA MODAL */}
      <BillingModal
        open={billingModalOpen}
        billing={billing}
        onClose={() => setBillingModalOpen(false)}
        onBillingUpdated={(next) => {
          setBilling(next);
          setWorkspaceNotice(
            `${next.planName} is now active! Your upgraded AI skill map quota is unlocked.`
          );
        }}
      />

      {/* SUPABASE AUTH WORKSPACE MODAL */}
      <AuthModal
        open={authModalOpen}
        reason={authReason}
        onClose={() => {
          setAuthModalOpen(false);
          setOpenGenAfterAuth(false);
        }}
        onSuccess={async (user) => {
          setCurrentUser(user);
          setWorkspaceNotice(null);
          await refreshRuntimeStats();
          const res = await fetch(
            `/api/skills/${encodeURIComponent(blueprint.id)}`,
            { cache: "no-store" }
          );
          if (res.ok) {
            const data = await res.json();
            if (data.blueprint) setBlueprint(data.blueprint);
          }
          if (openGenAfterAuth) {
            setOpenGenAfterAuth(false);
            setGenerateModalOpen(true);
          }
        }}
      />
    </div>
  );
}
