"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BookMarked,
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  Cpu,
  Database,
  Eye,
  GitBranch,
  GraduationCap,
  Layers,
  Loader2,
  Menu,
  MessageSquareText,
  Plus,
  Scale,
  Search,
  Send,
  Sparkles,
  Workflow,
  X,
} from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { launchRazorpayCheckout } from "@/lib/razorpay-client";
import type { PaidPlanTier } from "@/lib/billing";
import {
  LEARNING_PURPOSES,
  TONE_CLASSES,
  type AccentTone,
  type LearningPurposeId,
  type SkillSummaryDTO,
} from "@/lib/types";
import { cn } from "@/lib/utils";

export interface LandingSkillCardData extends SkillSummaryDTO {
  subtitle: string;
  topCourseByPurpose: Record<
    LearningPurposeId,
    {
      shortTitle: string;
      platform: string;
      score: number;
      coverage: number;
      depth: number;
      handsOn: number;
      visual: number;
    }
  >;
}

import type { AuthenticatedUserSummary } from "@/lib/supabase/server";

export interface LandingPageProps {
  skills: LandingSkillCardData[];
  dbStats: {
    blueprints: number;
    phases: number;
    modules: number;
    courses: number;
    resources: number;
  };
  aiModeLabel: string;
  currentUser?: AuthenticatedUserSummary | null;
}

const QUICK_GENERATE_ROLES = [
  "Rust Systems Engineering",
  "Quantitative Finance",
  "Cybersecurity & Ethical Hacking",
  "Product Management",
  "iOS App Development",
];

const FAQ_ITEMS = [
  {
    q: "How is THI Skills different from random YouTube playlists or generic course directories?",
    a: "Instead of dumping unranked links, THI Skills starts with a Macro-to-Micro Visual Blueprint (5 bottom-up engineering tiers + searchable Domain Explorer) so you see the whole territory first, then maps every topic into sequenced phases with explicit prerequisites, why-not-skip warnings, and side-by-side cross-platform course comparisons.",
  },
  {
    q: "How does the Course Recommendation Engine pick the #1 course?",
    a: "Every course across Coursera, Udemy, YouTube, University/OCW, and specialized platforms is scored on 4 transparent dimensions (Syllabus Coverage, Technical Depth, Hands-On Practice, Visual Intuition) combined with your selected Learning Purpose (Mental Map, Career Mastery, Hands-On Builder, First-Principles, or 30-Day Literacy). It also surfaces exact syllabus gaps and which runner-up course patches them.",
  },
  {
    q: "What is the Transformer-style Flow Explainer view?",
    a: "Inspired by Georgia Tech's Transformer Explainer, the Flow Explainer tab connects Layers → Phases → Topics → Courses (with an interactive Topic × Course dot matrix) → Best Picks & Category Fit → Books & Resources via live SVG Bezier ribbons. Hover or click any block to trace its complete upstream and downstream learning signal.",
  },
  {
    q: "Can I generate a phased roadmap for any custom skill or career role?",
    a: "Yes. Type any skill in the prompt box below or click '+ Map Any Skill' inside the Studio. Our Agentic AI Layer (Vercel AI SDK v4 + Domain Synthesis Engine) generates a complete 6-phase blueprint, knowledge map, cross-platform course comparison, segregated books/visuals, and 30-day schedule and persists it to your relational database.",
  },
  {
    q: "Does it work locally without an API key, and can I connect Gemini, OpenAI, or Supabase?",
    a: "Yes. Out of the box it runs instantaneously with SQLite and the built-in Domain Synthesis & Grounded Advisor Engine. Adding GOOGLE_GENERATIVE_AI_API_KEY or OPENAI_API_KEY activates live LLM synthesis, and copying prisma/schema.supabase.prisma switches cleanly to Supabase PostgreSQL.",
  },
  {
    q: "Are my checked syllabus topics, learning purpose, and AI Copilot chats saved?",
    a: "Every syllabus checkbox, purpose selection, daily study-hour preference, custom skill roadmap, and AI Copilot conversation is stored relationally across 6 Prisma tables so your mastery progress stays synced across sessions.",
  },
];

function classifyDomainGroup(domain: string, isCustom: boolean): string {
  if (isCustom) return "Custom AI";
  const d = domain.toLowerCase();
  if (/ai|intelligence|data|stat/.test(d)) return "AI & Data";
  if (/web|software|cloud|devops|infra|system|security/.test(d))
    return "Engineering & Cloud";
  if (/design|ui|ux|product|human/.test(d)) return "Design & Product";
  return "Engineering & Cloud";
}

export function SkillAtlasLandingPage({
  skills,
  dbStats,
  aiModeLabel,
  currentUser = null,
}: LandingPageProps) {
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [checkoutTier, setCheckoutTier] = useState<PaidPlanTier | null>(null);
  const [checkoutFeedback, setCheckoutFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handlePlanCheckout(tier: PaidPlanTier) {
    setCheckoutFeedback(null);
    if (!currentUser) {
      router.push(`/login?next=${encodeURIComponent(`/studio?billing=${tier}`)}`);
      return;
    }
    setCheckoutTier(tier);
    try {
      const result = await launchRazorpayCheckout(tier);
      if (result.ok && result.billing) {
        setCheckoutFeedback({
          type: "success",
          text: `${result.billing.planName} activated! Opening your upgraded Studio workspace…`,
        });
        router.push("/studio");
      } else if (!result.cancelled && result.error) {
        setCheckoutFeedback({ type: "error", text: result.error });
      }
    } finally {
      setCheckoutTier(null);
    }
  }

  const [previewSkillId, setPreviewSkillId] = useState<string>(
    skills[0]?.id ?? ""
  );
  const [previewTab, setPreviewTab] = useState<
    "BLUEPRINT" | "FLOW" | "ENGINE" | "EXPLORER"
  >("BLUEPRINT");
  const [previewPurpose, setPreviewPurpose] =
    useState<LearningPurposeId>("mental-map");

  const [domainFilter, setDomainFilter] = useState<string>("All Domains");
  const [roadmapQuery, setRoadmapQuery] = useState("");
  const [quickGeneratingRole, setQuickGeneratingRole] = useState<string | null>(
    null
  );

  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const [ctaSkill, setCtaSkill] = useState("Rust Systems Engineering");
  const [ctaPurpose, setCtaPurpose] = useState<LearningPurposeId>("career");
  const [isGeneratingCta, setIsGeneratingCta] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const activePreviewSkill =
    skills.find((s) => s.id === previewSkillId) ?? skills[0];

  const previewTopCourse =
    activePreviewSkill?.topCourseByPurpose[previewPurpose] ??
    activePreviewSkill?.topCourseByPurpose["mental-map"];

  const filteredRoadmaps = useMemo(() => {
    const q = roadmapQuery.trim().toLowerCase();
    return skills.filter((s) => {
      const group = classifyDomainGroup(s.domain, s.isCustom);
      if (domainFilter !== "All Domains" && group !== domainFilter) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.domain.toLowerCase().includes(q) ||
        s.subtitle.toLowerCase().includes(q) ||
        s.phases.some((p) => p.title.toLowerCase().includes(q))
      );
    });
  }, [skills, domainFilter, roadmapQuery]);

  async function generateAndLaunchSkill(
    skillName: string,
    purpose: LearningPurposeId = "mental-map"
  ) {
    const clean = skillName.trim();
    if (!clean) return;
    try {
      const res = await fetch("/api/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          skillName: clean,
          experienceLevel: "Complete Beginner",
          purpose,
        }),
      });
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (!res.ok) throw new Error("Generation failed");
      const data = await res.json();
      const slug = data.blueprint?.slug || data.blueprint?.id;
      router.push(`/studio?skill=${encodeURIComponent(slug)}&tab=visual-map`);
    } catch {
      setQuickGeneratingRole(null);
      setIsGeneratingCta(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f7f8] text-[#18181b]">
      {/* 1. ADAPTIVE STICKY HEADER */}
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 h-[60px] transition-all duration-200",
          scrolled
            ? "border-b border-[#e4e4e7] bg-[#f7f7f8]/92 backdrop-blur-md"
            : "bg-transparent"
        )}
      >
        <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between px-6">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex shrink-0 items-center gap-2.5">
              <span
                className={cn(
                  "inline-flex h-7 w-7 items-center justify-center rounded-[9px] transition",
                  scrolled
                    ? "bg-[#104bff] text-white"
                    : "bg-white text-[#104bff]"
                )}
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M12 3L20.5 7.5L12 12L3.5 7.5L12 3Z"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M3.5 12L12 16.5L20.5 12"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M3.5 16.5L12 21L20.5 16.5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.6"
                  />
                </svg>
              </span>
              <span
                className={cn(
                  "text-[15px] font-semibold tracking-[-0.025em] transition-colors",
                  scrolled ? "text-[#09090b]" : "text-white"
                )}
              >
                THI Skills
              </span>
            </Link>

            <nav className="hidden items-center gap-6 md:flex">
              {[
                { href: "#dashboard-preview", label: "Dashboard" },
                { href: "#roadmaps", label: "Domain Roadmaps" },
                { href: "#features", label: "Features" },
                { href: "#pricing", label: "Pricing" },
                { href: "#faq", label: "FAQ" },
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "text-[13px] font-medium transition-colors",
                    scrolled
                      ? "text-[#5f5f68] hover:text-[#18181b]"
                      : "text-white/80 hover:text-white"
                  )}
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/studio?tab=flow-explainer"
              className={cn(
                "hidden text-[13px] font-medium transition-colors md:inline-block",
                scrolled
                  ? "text-[#5f5f68] hover:text-[#18181b]"
                  : "text-white/85 hover:text-white"
              )}
            >
              Flow Explainer
            </Link>
            {!currentUser && (
              <Link
                href="/login"
                className={cn(
                  "hidden text-[13px] font-medium transition-colors sm:inline-block",
                  scrolled
                    ? "text-[#5f5f68] hover:text-[#18181b]"
                    : "text-white/85 hover:text-white"
                )}
              >
                Sign In
              </Link>
            )}
            <Link
              href="/studio"
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-[8px] px-3 text-[12.5px] font-medium transition-all active:translate-y-[1px] sm:px-3.5 sm:text-[13px]",
                scrolled
                  ? "bg-[#104bff] text-white hover:bg-[#0a3ee0]"
                  : "bg-white text-[#104bff] hover:bg-[#e9efff]"
              )}
            >
              <span className="max-w-[110px] truncate sm:max-w-none">
                {currentUser ? `${currentUser.displayName}'s Studio` : "Open Studio"}
              </span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              className={cn(
                "inline-flex h-8 w-8 items-center justify-center rounded-[8px] transition md:hidden",
                scrolled
                  ? "border border-[#e4e4e7] bg-white text-[#18181b] hover:bg-[#f4f4f6]"
                  : "border border-white/25 bg-white/10 text-white hover:bg-white/20"
              )}
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" strokeWidth={1.9} />
              ) : (
                <Menu className="h-4 w-4" strokeWidth={1.9} />
              )}
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="border-b border-[#e4e4e7] bg-white/98 px-5 py-4 shadow-[0_16px_40px_-12px_rgba(9,9,11,0.16)] backdrop-blur-xl md:hidden">
            <nav className="grid grid-cols-2 gap-1.5">
              {[
                { href: "#dashboard-preview", label: "Dashboard" },
                { href: "#roadmaps", label: "Domain Roadmaps" },
                { href: "#features", label: "Features" },
                { href: "#pricing", label: "Pricing" },
                { href: "#faq", label: "FAQ" },
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-[9px] px-3 py-2 text-[13px] font-medium text-[#18181b] transition hover:bg-[#f4f4f6] hover:text-[#104bff]"
                >
                  {item.label}
                </a>
              ))}
              <Link
                href="/studio?tab=flow-explainer"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-[9px] px-3 py-2 text-[13px] font-medium text-[#6C2BD9] transition hover:bg-[#f5f3ff]"
              >
                Flow Explainer
              </Link>
            </nav>
            <div className="mt-3 flex items-center gap-2 border-t border-[#eceef2] pt-3">
              {!currentUser && (
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex h-9 flex-1 items-center justify-center rounded-[9px] border border-[#e4e4e7] bg-white text-[13px] font-medium text-[#18181b]"
                >
                  Sign In
                </Link>
              )}
              <Link
                href="/studio"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[9px] bg-[#104bff] text-[13px] font-medium text-white"
              >
                Open Studio
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.8} />
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* 2. HERO SECTION — Full-bleed top/sides with smooth curved bottom edge */}
      <section className="blueprint-hero-vignette relative w-full overflow-hidden rounded-b-[24px] px-4 pb-[165px] pt-[88px] text-center text-white sm:rounded-b-[32px] sm:px-6 sm:pb-[225px] sm:pt-[116px] xl:rounded-b-[36px] xl:pb-[295px] xl:pt-[122px]">
        <div className="mx-auto grid max-w-[1260px] grid-cols-1 items-center gap-6 xl:grid-cols-[196px_minmax(0,1fr)_200px] 2xl:gap-8">
          {/* Left Compact Glass Instrument: Connected Phased Roadmap */}
          <div className="hidden xl:-mt-4 xl:block">
            <Link
              href={`/studio?skill=${encodeURIComponent(activePreviewSkill?.slug ?? "")}&tab=visual-map`}
              className="hero-glass-card group relative block overflow-hidden rounded-[15px] p-3 text-left transition-all duration-300 hover:-translate-y-0.5"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent"
              />

              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-[6px] bg-white/15 ring-1 ring-inset ring-white/25">
                    <Layers className="h-3 w-3 text-white" strokeWidth={1.9} />
                  </span>
                  <span className="font-mono text-[8.5px] font-semibold uppercase tracking-[0.13em] text-white/85">
                    Phased Track
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/18 px-1.5 py-0.5 font-mono text-[8px] font-medium text-emerald-100 ring-1 ring-inset ring-emerald-300/30">
                  <span className="h-1 w-1 rounded-full bg-emerald-300" />
                  {activePreviewSkill?.phaseCount ?? 6}p
                </span>
              </div>

              <div className="mt-2 truncate text-[11.5px] font-semibold tracking-[-0.015em] text-white">
                {activePreviewSkill?.title ?? "AI & ML Infrastructure"}
              </div>

              <div className="relative mt-2.5 space-y-1.5 pl-3.5">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-2 left-[4px] top-1.5 w-px bg-gradient-to-b from-white/70 via-white/30 to-white/10"
                />
                {(activePreviewSkill?.phases ?? [])
                  .slice(0, 3)
                  .map((ph, idx) => {
                    const isFirst = idx === 0;
                    return (
                      <div
                        key={ph.id}
                        className={cn(
                          "relative flex items-center justify-between gap-1.5 rounded-[8px] px-2 py-1 transition",
                          isFirst
                            ? "bg-white/[0.16] ring-1 ring-inset ring-white/25"
                            : "bg-white/[0.06] ring-1 ring-inset ring-white/[0.08] group-hover:bg-white/[0.10]"
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "absolute -left-[12.5px] top-1/2 -translate-y-1/2 rounded-full",
                            isFirst
                              ? "h-2 w-2 bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)] ring-2 ring-[#104bff]"
                              : "h-1.5 w-1.5 bg-white/45 ring-2 ring-[#104bff]/80"
                          )}
                        />
                        <div className="flex min-w-0 items-center gap-1">
                          <span className="font-mono text-[8.5px] font-semibold text-blue-100/80">
                            0{idx + 1}
                          </span>
                          <span className="truncate text-[10.5px] font-medium text-white">
                            {ph.title}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono text-[8.5px] text-white/75">
                          {ph.total}u
                        </span>
                      </div>
                    );
                  })}
              </div>

              <div className="mt-2.5 flex items-center justify-between border-t border-white/14 pt-2 text-[10px] font-medium text-white/85 group-hover:text-white">
                <span>View blueprint</span>
                <ArrowUpRight className="h-3 w-3 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </div>
            </Link>

            <div className="mt-2 inline-flex items-center gap-1 rounded-full border border-white/18 bg-white/[0.09] px-2.5 py-0.5 font-mono text-[8.5px] text-white/85 backdrop-blur-md">
              <CheckCircle2 className="h-2.5 w-2.5 text-emerald-300" strokeWidth={2} />
              <span>Prereq-locked sequence</span>
            </div>
          </div>

          {/* Center Hero Content — Wide, commanding focal column */}
          <div className="mx-auto flex w-full max-w-[820px] flex-col items-center">
            <Link
              href="/studio?tab=flow-explainer"
              className="group inline-flex items-center gap-2 rounded-full bg-white/15 py-1 pl-1.5 pr-3 text-[12px] font-medium text-white ring-1 ring-white/25 backdrop-blur-sm transition hover:bg-white/20"
            >
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#104bff]">
                THI Skills · Live
              </span>
              <span className="text-white/95">
                5-Tier Blueprints · Flow Explainer · Course Engine
              </span>
              <ArrowRight
                className="h-3.5 w-3.5 text-white/80 transition-transform group-hover:translate-x-0.5"
                strokeWidth={1.8}
              />
            </Link>

            <h1 className="mt-6 w-full text-[38px] font-medium leading-[0.98] tracking-[-0.045em] text-white [text-wrap:balance] sm:text-[60px] lg:text-[70px]">
              Master any skill with phased blueprints and course clarity.
            </h1>

            <p className="mt-5 max-w-[660px] text-[15.5px] leading-[1.58] text-white/88 sm:text-[17.5px]">
              See the entire skill architecture first, define your purpose of
              learning, compare courses across Coursera, Udemy, YouTube &amp; OCW,
              and follow sequenced phases backed by a grounded AI Copilot.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/studio"
                className="group inline-flex h-[42px] items-center gap-2 rounded-[10px] bg-white px-5 text-[14px] font-medium text-[#104bff] shadow-sm transition hover:bg-[#e9efff] active:translate-y-[1px]"
              >
                Open THI Skills Studio free
                <ArrowRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                  strokeWidth={1.8}
                />
              </Link>
              <a
                href="#roadmaps"
                className="inline-flex h-[42px] items-center rounded-[10px] px-5 text-[14px] font-medium text-white ring-1 ring-inset ring-white/35 transition hover:bg-white/10"
              >
                Explore domain roadmaps
              </a>
            </div>

            <p className="mt-4 font-mono text-[11px] leading-relaxed text-white/75 sm:text-[11.5px]">
              {dbStats.blueprints} Domain Atlases · {dbStats.phases} Sequenced
              Phases · {dbStats.modules} Syllabus Topics · {dbStats.courses}{" "}
              Compared Courses
            </p>

            {/* Mobile & Tablet Compact Frosted Preview Cards (shown below xl) */}
            <div className="mt-6 grid w-full max-w-[540px] grid-cols-1 gap-2.5 text-left sm:grid-cols-2 xl:hidden">
              <Link
                href={`/studio?skill=${encodeURIComponent(activePreviewSkill?.slug ?? "")}&tab=visual-map`}
                className="hero-glass-card flex items-center justify-between gap-3 rounded-[14px] p-3 transition hover:-translate-y-0.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-mono text-[8.5px] font-semibold uppercase tracking-[0.13em] text-white/80">
                    <Layers className="h-3 w-3 text-white" strokeWidth={1.9} />
                    <span>Phased Track · {activePreviewSkill?.phaseCount ?? 6}p</span>
                  </div>
                  <div className="mt-1 truncate text-[12px] font-semibold text-white">
                    {activePreviewSkill?.title ?? "AI & ML Infrastructure"}
                  </div>
                  <div className="mt-0.5 truncate text-[10.5px] text-blue-100/80">
                    01 {activePreviewSkill?.phases?.[0]?.title ?? "Foundations"}
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-white/80" />
              </Link>

              <Link
                href={`/studio?skill=${encodeURIComponent(activePreviewSkill?.slug ?? "")}&tab=course-engine`}
                className="hero-glass-card flex items-center justify-between gap-3 rounded-[14px] p-3 transition hover:-translate-y-0.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-mono text-[8.5px] font-semibold uppercase tracking-[0.13em] text-white/80">
                    <Scale className="h-3 w-3 text-white" strokeWidth={1.9} />
                    <span>#1 Best Pick</span>
                  </div>
                  <div className="mt-1 truncate text-[12px] font-semibold text-white">
                    {previewTopCourse?.shortTitle ?? "CS50 AI with Python"}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[10px] text-blue-100/80">
                    {previewTopCourse?.platform ?? "Harvard OCW"}
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-center justify-center rounded-[9px] bg-white px-2 py-1 text-[#0d3de0]">
                  <span className="font-mono text-[12.5px] font-bold leading-none">
                    {previewTopCourse?.score ?? 95}
                  </span>
                  <span className="font-mono text-[7px] font-semibold">FIT</span>
                </div>
              </Link>
            </div>
          </div>

          {/* Right Compact Glass Instrument: Cross-Platform Course Verdict */}
          <div className="hidden xl:mt-6 xl:block">
            <Link
              href={`/studio?skill=${encodeURIComponent(activePreviewSkill?.slug ?? "")}&tab=course-engine`}
              className="hero-glass-card group relative block overflow-hidden rounded-[15px] p-3 text-left transition-all duration-300 hover:-translate-y-0.5"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent"
              />

              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex h-4.5 w-4.5 items-center justify-center rounded-[6px] bg-white/15 ring-1 ring-inset ring-white/25">
                      <Scale className="h-2.5 w-2.5 text-white" strokeWidth={1.9} />
                    </span>
                    <span className="font-mono text-[8.5px] font-semibold uppercase tracking-[0.13em] text-white/85">
                      Best Pick
                    </span>
                  </div>
                  <div className="mt-1.5 truncate text-[11.5px] font-semibold leading-snug tracking-[-0.015em] text-white">
                    {previewTopCourse?.shortTitle ?? "CS50 AI with Python"}
                  </div>
                  <div className="font-mono text-[9px] text-blue-100/80">
                    {previewTopCourse?.platform ?? "Harvard OCW"}
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-center justify-center rounded-[10px] bg-white px-2 py-1 text-[#0d3de0] shadow-[0_6px_14px_-4px_rgba(4,16,68,0.35)]">
                  <span className="font-mono text-[13px] font-bold leading-none tracking-[-0.03em]">
                    {previewTopCourse?.score ?? 95}
                  </span>
                  <span className="mt-0.5 font-mono text-[7px] font-semibold uppercase tracking-wider text-[#104bff]/75">
                    FIT
                  </span>
                </div>
              </div>

              <div className="mt-2.5 grid grid-cols-2 gap-x-2.5 gap-y-2 rounded-[10px] bg-white/[0.07] p-2 ring-1 ring-inset ring-white/[0.10]">
                {[
                  { label: "Cover", val: previewTopCourse?.coverage ?? 94 },
                  { label: "Depth", val: previewTopCourse?.depth ?? 91 },
                  { label: "Build", val: previewTopCourse?.handsOn ?? 95 },
                  { label: "Visual", val: previewTopCourse?.visual ?? 93 },
                ].map((m) => (
                  <div key={m.label} className="space-y-0.5">
                    <div className="flex items-center justify-between font-mono text-[8px] text-white/85">
                      <span>{m.label}</span>
                      <span className="font-semibold text-white">{m.val}</span>
                    </div>
                    <div className="h-1 w-full overflow-hidden rounded-full bg-white/15">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#bfdbfe] to-white"
                        style={{ width: `${m.val}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-2 flex items-center justify-between border-t border-white/14 pt-2 text-[10px] font-medium text-white/85 group-hover:text-white">
                <span>Compare {activePreviewSkill?.courseCount ?? 5} courses</span>
                <ArrowUpRight className="h-3 w-3 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </div>
            </Link>

            <div className="mt-2 flex justify-end">
              <div className="inline-flex items-center gap-1 rounded-full border border-white/18 bg-white/[0.09] px-2.5 py-0.5 font-mono text-[8.5px] text-white/85 backdrop-blur-md">
                <Sparkles className="h-2.5 w-2.5 text-[#bfdbfe]" strokeWidth={2} />
                <span>Purpose-ranked</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. OVERLAPPING INTERACTIVE DASHBOARD SHOWCASE */}
      <section
        id="dashboard-preview"
        className="relative z-10 mx-auto -mt-[125px] max-w-[1200px] px-3 sm:-mt-[180px] sm:px-6 xl:-mt-[245px]"
      >
        <div className="rounded-[20px] bg-white p-1 shadow-[0_0_0_1px_#d4d4d8,0_2px_6px_-2px_rgba(0,0,0,0.10),0_60px_140px_-50px_rgba(0,0,0,0.16)] sm:rounded-[26px] sm:p-1.5">
          <div className="overflow-hidden rounded-[16px] bg-[#eeeff1] sm:rounded-[22px]">
            <div className="flex items-center justify-between gap-2 border-b border-[#e4e4e7] bg-white/95 px-3 py-2 sm:px-4 sm:py-2.5">
              <div className="flex shrink-0 items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#e4e4e7]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#e4e4e7]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#e4e4e7]" />
              </div>

              <div className="hidden max-w-[320px] truncate rounded-full bg-[#f2f2f4] px-3.5 py-1 font-mono text-[11px] text-[#5f5f68] sm:block md:max-w-none">
                thi.skills/studio?skill={activePreviewSkill?.slug ?? "ai-ml"}
              </div>

              <Link
                href={`/studio?skill=${encodeURIComponent(activePreviewSkill?.slug ?? "")}`}
                className="inline-flex shrink-0 items-center gap-1 text-[11.5px] font-medium text-[#104bff] hover:text-[#0a3ee0] sm:text-[12px]"
              >
                <span>Launch</span>
                <span className="hidden sm:inline">full dashboard</span>
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.8} />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-2 p-2 lg:grid-cols-12">
              {/* Left Pane */}
              <div className="studio-panel flex flex-col justify-between p-3.5 lg:col-span-3">
                <div>
                  <div className="flex items-center justify-between border-b border-[#eceef2] pb-2.5">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#71717a]">
                      Skills &amp; Phases
                    </span>
                    <span className="rounded-full bg-[#f2f2f4] px-2 py-0.5 font-mono text-[10px] text-[#18181b]">
                      {skills.length}
                    </span>
                  </div>

                  <div className="mt-2.5 space-y-1">
                    {skills.slice(0, 5).map((s) => {
                      const active = s.id === activePreviewSkill?.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setPreviewSkillId(s.id)}
                          className={cn(
                            "flex w-full items-center justify-between rounded-[9px] px-2.5 py-2 text-left text-[12px] transition",
                            active
                              ? "bg-[#104bff]/[0.09] font-semibold text-[#104bff]"
                              : "text-[#3f3f46] hover:bg-[#f2f2f4]"
                          )}
                        >
                          <span className="truncate pr-2">{s.title}</span>
                          <span className="shrink-0 font-mono text-[10px] text-[#71717a]">
                            {s.phaseCount}p
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {activePreviewSkill && (
                  <div className="mt-3 rounded-[10px] bg-[#f4f5f8] p-2.5">
                    <div className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#71717a]">
                      Sequenced Track
                    </div>
                    <div className="mt-1.5 space-y-1">
                      {activePreviewSkill.phases.slice(0, 3).map((p, idx) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between text-[11px] text-[#3f3f46]"
                        >
                          <span className="truncate">
                            0{idx + 1}. {p.title}
                          </span>
                          <span className="ml-1 shrink-0 font-mono text-[9.5px] text-[#71717a]">
                            {p.total}u
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Center Pane */}
              <div className="studio-panel flex flex-col p-3.5 sm:p-4 lg:col-span-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eceef2] pb-3">
                  <div className="no-scrollbar inline-flex max-w-full overflow-x-auto rounded-[9px] bg-[#f2f2f4] p-0.5">
                    {(
                      [
                        { id: "BLUEPRINT", label: "Visual Blueprint" },
                        { id: "FLOW", label: "Flow Explainer" },
                        { id: "ENGINE", label: "Course Engine" },
                        { id: "EXPLORER", label: "Domain Explorer" },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setPreviewTab(t.id)}
                        className={cn(
                          "rounded-[7px] px-2.5 py-1 text-[11.5px] font-medium transition",
                          previewTab === t.id
                            ? "bg-white text-[#104bff] shadow-2xs"
                            : "text-[#5f5f68] hover:text-[#18181b]"
                        )}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <span className="font-mono text-[10px] text-[#16794a]">
                    Live DB synced
                  </span>
                </div>

                <div className="mt-4 flex-1">
                  {previewTab === "BLUEPRINT" && activePreviewSkill && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#104bff]">
                            5-TIER BOTTOM-UP REFERENCE ARCHITECTURE
                          </div>
                          <div className="mt-0.5 text-[14.5px] font-semibold text-[#18181b]">
                            {activePreviewSkill.title}
                          </div>
                        </div>
                        <span className="rounded-md bg-[#f4f4f6] px-2 py-0.5 font-mono text-[10px] text-[#52525b]">
                          {activePreviewSkill.timeline}
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        {[
                          {
                            tier: "V — APPLICATION & SCALE",
                            color:
                              "border-[#a855f7]/35 bg-[#faf5ff]/60 text-[#7e22ce]",
                            phase:
                              activePreviewSkill.phases[
                                activePreviewSkill.phases.length - 1
                              ]?.title || "Capstone Mastery",
                            tag: `Phase 0${activePreviewSkill.phaseCount}`,
                          },
                          {
                            tier: "III — CORE MODELS & ENGINEERING",
                            color:
                              "border-[#0d9488]/35 bg-[#f0fdfa]/60 text-[#0f766e]",
                            phase:
                              activePreviewSkill.phases[
                                Math.floor(activePreviewSkill.phaseCount / 2)
                              ]?.title || "Applied Core",
                            tag: `Phase 0${Math.floor(activePreviewSkill.phaseCount / 2) + 1}`,
                          },
                          {
                            tier: "I — FOUNDATIONAL SYSTEMS",
                            color:
                              "border-[#94a3b8]/45 bg-[#f8fafc] text-[#475569]",
                            phase:
                              activePreviewSkill.phases[0]?.title ||
                              "First-Principles",
                            tag: "Phase 01",
                          },
                        ].map((row) => (
                          <div
                            key={row.tier}
                            className={cn(
                              "flex items-center justify-between gap-2 rounded-[10px] border px-3 py-2.5",
                              row.color
                            )}
                          >
                            <div className="min-w-0">
                              <div className="font-mono text-[9px] font-semibold uppercase tracking-wider">
                                {row.tier}
                              </div>
                              <div className="truncate text-[12.5px] font-semibold text-[#18181b]">
                                {row.phase}
                              </div>
                            </div>
                            <span className="shrink-0 rounded-md bg-white px-2 py-0.5 font-mono text-[10px] font-medium text-[#18181b] shadow-2xs">
                              {row.tag} →
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {previewTab === "FLOW" && (
                    <div className="space-y-3">
                      <div>
                        <div className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#6C2BD9]">
                          TRANSFORMER-STYLE END-TO-END FLOW EXPLAINER
                        </div>
                        <div className="mt-0.5 text-[14px] font-semibold text-[#18181b]">
                          Layers → Phases → Topics → Courses → Books
                        </div>
                      </div>

                      <div className="rounded-[12px] border border-[#eceef2] bg-white p-3">
                        <svg
                          viewBox="0 0 520 150"
                          className="h-[145px] w-full"
                          aria-label="Interactive flow preview"
                        >
                          <defs>
                            <linearGradient id="mini-sb" x1="0" y1="0" x2="1" y2="0">
                              <stop offset="0%" stopColor="#CBD5E1" />
                              <stop offset="100%" stopColor="#93C5FD" />
                            </linearGradient>
                            <linearGradient id="mini-bm" x1="0" y1="0" x2="1" y2="0">
                              <stop offset="0%" stopColor="#93C5FD" />
                              <stop offset="100%" stopColor="#6EE7B7" />
                            </linearGradient>
                            <linearGradient id="mini-mp" x1="0" y1="0" x2="1" y2="0">
                              <stop offset="0%" stopColor="#86EFAC" />
                              <stop offset="100%" stopColor="#C4B5FD" />
                            </linearGradient>
                            <linearGradient id="mini-pa" x1="0" y1="0" x2="1" y2="0">
                              <stop offset="0%" stopColor="#C4B5FD" />
                              <stop offset="100%" stopColor="#FCD34D" />
                            </linearGradient>
                          </defs>
                          <path d="M84,34 C115,34 115,44 146,44 L146,56 C115,56 115,46 84,46 Z" fill="url(#mini-sb)" opacity="0.65" />
                          <path d="M84,92 C115,92 115,96 146,96 L146,108 C115,108 115,104 84,104 Z" fill="url(#mini-sb)" opacity="0.65" />
                          <path d="M214,44 C242,44 242,36 270,36 L270,48 C242,48 242,56 214,56 Z" fill="url(#mini-bm)" opacity="0.7" />
                          <path d="M214,96 C242,96 242,84 270,84 L270,96 C242,96 242,108 214,108 Z" fill="url(#mini-bm)" opacity="0.7" />
                          <path d="M338,36 C366,36 366,46 394,46 L394,60 C366,60 366,48 338,48 Z" fill="url(#mini-mp)" opacity="0.78" />
                          <path d="M338,84 C366,84 366,94 394,94 L394,106 C366,106 366,96 338,96 Z" fill="url(#mini-mp)" opacity="0.6" />
                          <path d="M460,48 C478,48 478,52 496,52 L496,62 C478,62 478,58 460,58 Z" fill="url(#mini-pa)" opacity="0.7" />

                          <rect x="8" y="24" width="76" height="32" rx="7" fill="#F8FAFC" stroke="#CBD5E1" />
                          <text x="16" y="44" fontSize="10" fontWeight="600" fill="#334155">Layers I–V</text>
                          <rect x="8" y="80" width="76" height="32" rx="7" fill="#F8FAFC" stroke="#CBD5E1" />
                          <text x="16" y="100" fontSize="10" fontWeight="600" fill="#334155">Foundations</text>

                          <rect x="146" y="34" width="68" height="30" rx="7" fill="#EFF6FF" stroke="#93C5FD" />
                          <text x="155" y="53" fontSize="10" fontWeight="600" fill="#1D4ED8">Phase 01</text>
                          <rect x="146" y="86" width="68" height="30" rx="7" fill="#EFF6FF" stroke="#93C5FD" />
                          <text x="155" y="105" fontSize="10" fontWeight="600" fill="#1D4ED8">Phase 04</text>

                          <rect x="270" y="26" width="68" height="30" rx="7" fill="#ECFDF5" stroke="#6EE7B7" />
                          <text x="279" y="45" fontSize="10" fontWeight="600" fill="#047857">Core Topics</text>
                          <rect x="270" y="74" width="68" height="30" rx="7" fill="#FEF2F2" stroke="#FCA5A5" />
                          <text x="279" y="93" fontSize="10" fontWeight="600" fill="#B91C1C">Prereqs</text>

                          <rect x="394" y="32" width="66" height="36" rx="8" fill="#F5F3FF" stroke="#7E3AF2" strokeWidth="1.5" />
                          <text x="403" y="48" fontSize="9.5" fontWeight="700" fill="#6C2BD9">#1 Course</text>
                          <text x="403" y="61" fontSize="9" fill="#6C2BD9">58.4% fit</text>
                          <rect x="394" y="82" width="66" height="30" rx="8" fill="#FFFFFF" stroke="#DDD6FE" />
                          <text x="403" y="101" fontSize="9.5" fontWeight="600" fill="#4B5563">Runner-Up</text>

                          <circle cx="506" cy="57" r="7" fill="#F59E0B" />
                          <circle cx="506" cy="96" r="6" fill="#0D9488" />
                        </svg>
                      </div>
                    </div>
                  )}

                  {previewTab === "ENGINE" && previewTopCourse && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#104bff]">
                          TRY PURPOSE-DRIVEN COURSE RE-RANKING
                        </div>
                        <div className="flex gap-1">
                          {(
                            [
                              { id: "mental-map", label: "Mental Map" },
                              { id: "career", label: "Career" },
                              { id: "builder", label: "Builder" },
                            ] as const
                          ).map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => setPreviewPurpose(p.id)}
                              className={cn(
                                "rounded-md px-2 py-0.5 text-[10.5px] font-medium transition",
                                previewPurpose === p.id
                                  ? "bg-[#104bff] text-white"
                                  : "bg-[#f2f2f4] text-[#52525b] hover:text-[#18181b]"
                              )}
                            >
                              {p.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-[12px] border border-[#104bff]/25 bg-[#fafcff] p-3.5">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#104bff] px-2 py-0.5 font-mono text-[9.5px] font-semibold text-white">
                              <Award className="h-3 w-3" /> #1 BEST PICK
                            </span>
                            <div className="mt-1.5 text-[14.5px] font-semibold text-[#18181b]">
                              {previewTopCourse.shortTitle}
                            </div>
                            <div className="font-mono text-[10.5px] text-[#71717a]">
                              {previewTopCourse.platform}
                            </div>
                          </div>
                          <div className="font-mono text-[20px] font-bold text-[#104bff]">
                            {previewTopCourse.score}
                            <span className="text-[11px] font-normal text-[#71717a]">
                              /100
                            </span>
                          </div>
                        </div>

                        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {[
                            { l: "Coverage", v: previewTopCourse.coverage, c: "#104bff" },
                            { l: "Depth", v: previewTopCourse.depth, c: "#6a4cf5" },
                            { l: "Hands-On", v: previewTopCourse.handsOn, c: "#1f9e68" },
                            { l: "Visual", v: previewTopCourse.visual, c: "#d97706" },
                          ].map((b) => (
                            <div key={b.l}>
                              <div className="flex justify-between font-mono text-[9.5px] text-[#71717a]">
                                <span>{b.l}</span>
                                <span className="font-semibold text-[#18181b]">{b.v}</span>
                              </div>
                              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#eceef2]">
                                <div
                                  className="h-full rounded-full"
                                  style={{ width: `${b.v}%`, backgroundColor: b.c }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {previewTab === "EXPLORER" && activePreviewSkill && (
                    <div className="space-y-2.5">
                      <div className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#104bff]">
                        COURSE-AWARE DOMAIN EXPLORER
                      </div>
                      <div className="space-y-1.5">
                        {activePreviewSkill.phases.slice(0, 3).map((ph, idx) => (
                          <div
                            key={ph.id}
                            className="flex items-center justify-between gap-2 rounded-[10px] border border-[#eceef2] bg-[#fafbfc] px-3 py-2"
                          >
                            <div className="min-w-0">
                              <div className="truncate text-[12.5px] font-semibold text-[#18181b]">
                                {ph.title}
                              </div>
                              <div className="font-mono text-[10px] text-[#71717a]">
                                {ph.total} syllabus units · Phase 0{idx + 1}
                              </div>
                            </div>
                            <span className="shrink-0 rounded-md border border-[#104bff]/20 bg-[#104bff]/[0.08] px-2 py-0.5 font-mono text-[9.5px] font-medium text-[#104bff]">
                              {previewTopCourse?.shortTitle} · deep
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Pane */}
              <div className="studio-panel flex flex-col justify-between p-3.5 lg:col-span-3">
                <div>
                  <div className="flex items-center justify-between border-b border-[#eceef2] pb-2.5">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#71717a]">
                      Quick Open
                    </span>
                    <span className="h-2 w-2 rounded-full bg-[#1f9e68]" />
                  </div>

                  <div className="mt-2.5 space-y-1.5">
                    {[
                      { label: "Visual Blueprint", tab: "visual-map", icon: Layers },
                      { label: "Flow Explainer", tab: "flow-explainer", icon: Workflow },
                      { label: "Course Engine", tab: "course-engine", icon: Scale },
                      { label: "Books & Resources", tab: "resources", icon: BookOpen },
                      { label: "AI Copilot", tab: "ai-chat", icon: MessageSquareText },
                    ].map((link) => {
                      const Icon = link.icon;
                      return (
                        <Link
                          key={link.tab}
                          href={`/studio?skill=${encodeURIComponent(activePreviewSkill?.slug ?? "")}&tab=${link.tab}`}
                          className="group flex items-center justify-between rounded-[9px] border border-[#eceef2] bg-[#fafbfc] px-2.5 py-2 text-[12px] font-medium text-[#27272a] transition hover:border-[#104bff]/40 hover:bg-white hover:text-[#104bff]"
                        >
                          <span className="inline-flex items-center gap-2">
                            <Icon className="h-3.5 w-3.5 text-[#71717a] group-hover:text-[#104bff]" />
                            {link.label}
                          </span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-[#a1a1aa] group-hover:text-[#104bff]" />
                        </Link>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-3 rounded-[10px] bg-[#18181b] px-3 py-2.5 text-white">
                  <div className="font-mono text-[9.5px] uppercase tracking-wider text-white/60">
                    Active AI Layer
                  </div>
                  <div className="mt-0.5 truncate text-[11.5px] font-medium">
                    {aiModeLabel}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. INTERACTIVE DOMAIN ROADMAPS DIRECTORY */}
      <section id="roadmaps" className="mx-auto max-w-[1200px] px-6 py-24">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#104bff]">
              DOMAIN ROADMAPS · LIVE DATABASE
            </span>
            <h2 className="mt-2 text-[30px] font-medium leading-[1.06] tracking-[-0.035em] text-[#18181b] sm:text-[42px]">
              Pick a domain roadmap. Start in seconds.
            </h2>
            <p className="mt-2.5 max-w-[600px] text-[15.5px] leading-relaxed text-[#5f5f68]">
              Every roadmap opens directly into its 5-tier bottom-up blueprint,
              interactive Flow Explainer, and cross-platform Course
              Recommendation Engine.
            </p>
          </div>

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8c8c96]"
              strokeWidth={1.8}
            />
            <input
              type="text"
              value={roadmapQuery}
              onChange={(e) => setRoadmapQuery(e.target.value)}
              placeholder="Search skills or phases..."
              className="h-9 w-[230px] rounded-[9px] border border-[#e4e4e7] bg-white pl-8 pr-3 text-[12.5px] text-[#18181b] placeholder:text-[#8c8c96] focus:border-[#104bff] focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-1.5">
          {[
            "All Domains",
            "AI & Data",
            "Engineering & Cloud",
            "Design & Product",
            "Custom AI",
          ].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setDomainFilter(cat)}
              className={cn(
                "rounded-[9px] border px-3.5 py-1.5 text-[12.5px] font-medium transition",
                domainFilter === cat
                  ? "border-[#18181b] bg-[#18181b] text-white"
                  : "border-[#e4e4e7] bg-white text-[#52525b] hover:border-[#d4d4d8] hover:text-[#18181b]"
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredRoadmaps.map((skill) => {
            const topCourse = skill.topCourseByPurpose["mental-map"];
            return (
              <article
                key={skill.id}
                onClick={() =>
                  router.push(
                    `/studio?skill=${encodeURIComponent(skill.slug)}&tab=visual-map`
                  )
                }
                className="group flex cursor-pointer flex-col justify-between rounded-[16px] border border-[#e4e4e7] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.025)] transition hover:-translate-y-0.5 hover:border-[#104bff]/40 hover:shadow-[0_12px_32px_-14px_rgba(16,75,255,0.16)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#104bff]">
                      {skill.domain}
                    </span>
                    <span className="shrink-0 rounded-full bg-[#f4f4f6] px-2 py-0.5 font-mono text-[10px] text-[#52525b]">
                      {skill.timeline}
                    </span>
                  </div>

                  <h3 className="mt-2 text-[18px] font-semibold tracking-[-0.025em] text-[#09090b] group-hover:text-[#104bff]">
                    {skill.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-[#5f5f68]">
                    {skill.subtitle}
                  </p>

                  <div className="mt-3.5 flex flex-wrap items-center gap-2 font-mono text-[10.5px] text-[#52525b]">
                    <span className="rounded-md bg-[#f4f4f6] px-2 py-0.5">
                      {skill.phaseCount} Phases
                    </span>
                    <span className="rounded-md bg-[#f4f4f6] px-2 py-0.5">
                      {skill.moduleCount} Topics
                    </span>
                    <span className="rounded-md bg-[#f4f4f6] px-2 py-0.5">
                      {skill.courseCount} Courses
                    </span>
                  </div>

                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {skill.phases.slice(0, 4).map((ph, idx) => {
                      const pTone =
                        TONE_CLASSES[ph.color as AccentTone] ??
                        TONE_CLASSES.cobalt;
                      return (
                        <Link
                          key={ph.id}
                          href={`/studio?skill=${encodeURIComponent(skill.slug)}&tab=visual-map&phase=${encodeURIComponent(ph.phaseKey)}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 rounded-md border border-[#eceef2] bg-[#fafbfc] px-2 py-0.5 text-[11px] text-[#3f3f46] transition hover:border-[#104bff]/40 hover:text-[#104bff]"
                        >
                          <span
                            className={cn("h-1.5 w-1.5 rounded-full", pTone.dot)}
                          />
                          <span className="font-mono text-[9.5px] text-[#71717a]">
                            0{idx + 1}
                          </span>
                          <span className="max-w-[110px] truncate">
                            {ph.title}
                          </span>
                        </Link>
                      );
                    })}
                    {skill.phases.length > 4 && (
                      <span className="rounded-md px-1.5 py-0.5 font-mono text-[10px] text-[#71717a]">
                        +{skill.phases.length - 4} more
                      </span>
                    )}
                  </div>

                  {topCourse && (
                    <div className="mt-3.5 flex items-center justify-between rounded-[10px] border border-[#eceef2] bg-[#fafbff] px-3 py-2 text-[11.5px]">
                      <span className="truncate text-[#52525b]">
                        <strong className="font-semibold text-[#18181b]">
                          #1 Pick:
                        </strong>{" "}
                        {topCourse.shortTitle}
                      </span>
                      <span className="ml-2 shrink-0 font-mono text-[10.5px] font-semibold text-[#104bff]">
                        {topCourse.score}/100
                      </span>
                    </div>
                  )}
                </div>

                <div
                  className="mt-4 flex items-center gap-1.5 border-t border-[#f0f0f3] pt-3.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Link
                    href={`/studio?skill=${encodeURIComponent(skill.slug)}&tab=visual-map`}
                    className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-[8px] bg-[#104bff] px-3 text-[12px] font-medium text-white transition hover:bg-[#0a3ee0]"
                  >
                    Open Blueprint
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.8} />
                  </Link>
                  <Link
                    href={`/studio?skill=${encodeURIComponent(skill.slug)}&tab=flow-explainer`}
                    className="inline-flex h-8 items-center justify-center gap-1 rounded-[8px] border border-[#e4e4e7] bg-white px-2.5 text-[11.5px] font-medium text-[#3f3f46] transition hover:border-[#7E3AF2] hover:text-[#6C2BD9]"
                  >
                    <Workflow className="h-3.5 w-3.5" />
                    Flow
                  </Link>
                  <Link
                    href={`/studio?skill=${encodeURIComponent(skill.slug)}&tab=course-engine`}
                    className="inline-flex h-8 items-center justify-center gap-1 rounded-[8px] border border-[#e4e4e7] bg-white px-2.5 text-[11.5px] font-medium text-[#3f3f46] transition hover:border-[#104bff] hover:text-[#104bff]"
                  >
                    <Scale className="h-3.5 w-3.5" />
                    Courses
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        {/* 1-Click Generate Popular Career Role Strip */}
        <div className="mt-6 flex flex-col items-start justify-between gap-3 rounded-[16px] border border-[#e4e4e7] bg-white px-5 py-4 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#104bff]">
              <Sparkles className="h-3.5 w-3.5" />
              INSTANT UNIVERSAL GENERATOR
            </div>
            <div className="mt-0.5 text-[14px] font-semibold text-[#18181b]">
              Don&apos;t see your target skill? Generate a complete phased atlas
              in 1 click:
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_GENERATE_ROLES.map((role) => {
              const busy = quickGeneratingRole === role;
              return (
                <button
                  key={role}
                  type="button"
                  disabled={Boolean(quickGeneratingRole)}
                  onClick={() => {
                    setQuickGeneratingRole(role);
                    generateAndLaunchSkill(role, "career");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#e4e4e7] bg-[#f8f9fa] px-3 py-1.5 text-[12px] font-medium text-[#18181b] transition hover:border-[#104bff] hover:bg-[#104bff]/[0.05] hover:text-[#104bff] disabled:opacity-50"
                >
                  {busy ? (
                    <Loader2 className="h-3 w-3 animate-spin text-[#104bff]" />
                  ) : (
                    <Plus className="h-3 w-3 text-[#104bff]" />
                  )}
                  {role}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. BENTO FEATURE SHOWCASE */}
      <section id="features" className="bg-white py-24">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="max-w-[660px]">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#104bff]">
              PLATFORM CAPABILITIES
            </span>
            <h2 className="mt-2 text-[30px] font-medium leading-[1.05] tracking-[-0.035em] text-[#18181b] sm:text-[44px]">
              Everything required to go from zero to mastery.
            </h2>
            <p className="mt-3 text-[15.5px] leading-relaxed text-[#5f5f68]">
              Designed as one calm, minimal workspace — uniting bottom-up
              architecture maps, interactive flow diagrams, course benchmarks,
              and grounded AI guidance.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* Feature 1 (span 2) */}
            <div className="flex flex-col rounded-[16px] border border-[#e4e4e7] bg-white p-2 pb-5 transition hover:-translate-y-0.5 hover:border-[#d4d4d8] md:col-span-2">
              <div className="flex h-[220px] flex-col justify-between rounded-[10px] bg-[#f4f5f8] p-5">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-[#104bff]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#104bff]">
                    5-Tier Bottom-Up Reference Stack
                  </span>
                  <Link
                    href="/studio?tab=visual-map"
                    className="inline-flex items-center gap-1 font-mono text-[10.5px] font-medium text-[#104bff] hover:underline"
                  >
                    Try Blueprint <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {[
                    {
                      num: "13–15",
                      tier: "V · Application",
                      phase: "Phase 07 · Agents",
                      color: "border-[#a855f7]/35 text-[#7e22ce]",
                    },
                    {
                      num: "05–09",
                      tier: "III · Computation",
                      phase: "Phases 03–05 · ML/LLMs",
                      color: "border-[#0d9488]/35 text-[#0f766e]",
                    },
                    {
                      num: "01–02",
                      tier: "I · Foundations",
                      phase: "Phases 01–02 · Math/CS",
                      color: "border-[#94a3b8]/50 text-[#475569]",
                    },
                  ].map((item) => (
                    <div
                      key={item.tier}
                      className={cn(
                        "rounded-[10px] border bg-white p-3.5 shadow-[0_10px_24px_-16px_rgba(0,0,0,0.12)]",
                        item.color
                      )}
                    >
                      <div className="font-mono text-[9.5px] font-bold uppercase">
                        LAYERS {item.num}
                      </div>
                      <div className="mt-1 text-[13px] font-semibold text-[#18181b]">
                        {item.tier}
                      </div>
                      <div className="mt-1.5 inline-block rounded bg-[#f4f4f6] px-2 py-0.5 font-mono text-[9.5px] text-[#52525b]">
                        {item.phase}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-4 px-3">
                <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-[#18181b]">
                  Bottom-Up Architecture with Inline Phases &amp; Courses.
                </h3>
                <p className="mt-1 text-[13.5px] leading-[1.55] text-[#5f5f68]">
                  Every engineering layer displays its respective phases inline
                  and expands on click into topic breakdowns and visual course
                  score bars.
                </p>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="flex flex-col rounded-[16px] border border-[#e4e4e7] bg-white p-2 pb-5 transition hover:-translate-y-0.5 hover:border-[#d4d4d8]">
              <div className="flex h-[220px] flex-col justify-between rounded-[10px] bg-[#faf8ff] p-5">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-[#7E3AF2]/12 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#6C2BD9]">
                    Transformer-Style Flow
                  </span>
                  <Link
                    href="/studio?tab=flow-explainer"
                    className="inline-flex items-center gap-1 font-mono text-[10.5px] font-medium text-[#6C2BD9] hover:underline"
                  >
                    Open <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
                <div className="space-y-2 rounded-[10px] border border-[#dcd7fe] bg-white p-3.5">
                  <div className="flex items-center justify-between font-mono text-[10px] text-[#6C2BD9]">
                    <span>Topic × Course Matrix</span>
                    <span>81 links</span>
                  </div>
                  <div className="grid grid-cols-5 gap-2 py-1">
                    {[
                      "#6C2BD9",
                      "#10B981",
                      "#F59E0B",
                      "#E5E7EB",
                      "#6C2BD9",
                      "#10B981",
                      "#6C2BD9",
                      "#10B981",
                      "#F59E0B",
                      "#10B981",
                    ].map((c, i) => (
                      <span
                        key={i}
                        className="mx-auto h-3.5 w-3.5 rounded-full"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#f3f4f6]">
                    <div className="h-full w-[68%] rounded-full bg-[#7E3AF2]" />
                  </div>
                </div>
              </div>
              <div className="mt-4 px-3">
                <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-[#18181b]">
                  Interactive 6-Stage Flow Explainer.
                </h3>
                <p className="mt-1 text-[13.5px] leading-[1.55] text-[#5f5f68]">
                  Trace tapered Bezier ribbons from Layers → Phases → Topics →
                  Courses → Categories → Books with live Softmax match bars.
                </p>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="flex flex-col rounded-[16px] border border-[#e4e4e7] bg-white p-2 pb-5 transition hover:-translate-y-0.5 hover:border-[#d4d4d8]">
              <div className="flex h-[220px] flex-col justify-between rounded-[10px] bg-[#f4f5f8] p-5">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-[#104bff]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#104bff]">
                    Best-Fit Matrix
                  </span>
                  <Link
                    href="/studio?tab=course-engine"
                    className="inline-flex items-center gap-1 font-mono text-[10.5px] font-medium text-[#104bff] hover:underline"
                  >
                    Compare <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
                <div className="space-y-1.5 rounded-[10px] border border-[#e4e4e7] bg-white p-3">
                  {[
                    { n: "Harvard CS50 AI", s: "★ 98" },
                    { n: "Andrew Ng ML Spec", s: "★ 96" },
                    { n: "Karpathy Zero to Hero", s: "★ 98" },
                  ].map((r) => (
                    <div
                      key={r.n}
                      className="flex items-center justify-between text-[11.5px]"
                    >
                      <span className="truncate font-medium text-[#18181b]">
                        {r.n}
                      </span>
                      <span className="rounded bg-[#104bff] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-white">
                        {r.s}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-4 px-3">
                <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-[#18181b]">
                  Cross-Platform Course Engine.
                </h3>
                <p className="mt-1 text-[13.5px] leading-[1.55] text-[#5f5f68]">
                  Compare Coursera, Udemy, YouTube &amp; OCW side-by-side with
                  full syllabus inspection, gap patching, and purpose winners.
                </p>
              </div>
            </div>

            {/* Feature 4 */}
            <div className="flex flex-col rounded-[16px] border border-[#e4e4e7] bg-white p-2 pb-5 transition hover:-translate-y-0.5 hover:border-[#d4d4d8]">
              <div className="flex h-[220px] flex-col justify-between rounded-[10px] bg-[#f4f5f8] p-5">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-[#1f9e68]/12 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#16794a]">
                    Ecosystem &amp; Guidance
                  </span>
                  <Link
                    href="/studio?tab=resources"
                    className="inline-flex items-center gap-1 font-mono text-[10.5px] font-medium text-[#16794a] hover:underline"
                  >
                    Browse <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { icon: BookMarked, l: "Canonical Books" },
                    { icon: Eye, l: "Visual Sandboxes" },
                    { icon: CalendarClock, l: "30-Day Sprints" },
                    { icon: GraduationCap, l: "Daily Routine" },
                  ].map((it) => {
                    const Icon = it.icon;
                    return (
                      <div
                        key={it.l}
                        className="flex items-center gap-2 rounded-[9px] border border-[#e4e4e7] bg-white p-2.5 text-[11.5px] font-medium text-[#18181b]"
                      >
                        <Icon className="h-3.5 w-3.5 text-[#104bff]" />
                        <span className="truncate">{it.l}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="mt-4 px-3">
                <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-[#18181b]">
                  Segregated Resources &amp; 30-Day Plan.
                </h3>
                <p className="mt-1 text-[13.5px] leading-[1.55] text-[#5f5f68]">
                  Books with chapter breakdowns, interactive visualizers, quick
                  decision matrices, and an adjustable daily study routine.
                </p>
              </div>
            </div>

            {/* Feature 5 */}
            <div className="flex flex-col rounded-[16px] border border-[#e4e4e7] bg-white p-2 pb-5 transition hover:-translate-y-0.5 hover:border-[#d4d4d8]">
              <div className="flex h-[220px] flex-col justify-between rounded-[10px] bg-[#f4f5f8] p-5">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-[#6a4cf5]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#6a4cf5]">
                    Agentic AI + Prisma DB
                  </span>
                  <Link
                    href="/studio?tab=ai-chat"
                    className="inline-flex items-center gap-1 font-mono text-[10.5px] font-medium text-[#6a4cf5] hover:underline"
                  >
                    Ask AI <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
                <div className="space-y-2 rounded-[10px] border border-[#e4e4e7] bg-white p-3">
                  <div className="flex items-center gap-2 text-[11.5px] font-semibold text-[#18181b]">
                    <Database className="h-3.5 w-3.5 text-[#1f9e68]" />
                    6 Normalized Relational Tables
                  </div>
                  <div className="flex items-center gap-2 text-[11.5px] font-semibold text-[#18181b]">
                    <Cpu className="h-3.5 w-3.5 text-[#104bff]" />
                    Vercel AI SDK v4 + Zod Actions
                  </div>
                  <div className="flex items-center gap-2 text-[11.5px] text-[#52525b]">
                    <GitBranch className="h-3.5 w-3.5 text-[#6a4cf5]" />
                    Switch purpose or mark phases via chat
                  </div>
                </div>
              </div>
              <div className="mt-4 px-3">
                <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-[#18181b]">
                  Grounded AI Copilot &amp; Phased DB.
                </h3>
                <p className="mt-1 text-[13.5px] leading-[1.55] text-[#5f5f68]">
                  Chat directly against your live syllabus, course gaps, and
                  progress — and mutate your database safely from natural
                  language.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. PRICING SECTION — Student-Friendly Indian INR Standards */}
      <section id="pricing" className="bg-[#eeeff1] py-20 sm:py-24">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div className="max-w-[680px]">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#104bff]">
                STUDENT-FRIENDLY INDIAN PRICING · INR (₹)
              </span>
              <h2 className="mt-2 text-[28px] font-medium leading-[1.06] tracking-[-0.035em] text-[#18181b] sm:text-[42px]">
                Almost everything free. Affordable plans built for India.
              </h2>
              <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#5f5f68] sm:text-[15.5px]">
                Get full access to visual blueprints, course comparisons, and up
                to 10 AI skill maps for ₹0. Upgrade only when you want higher AI
                quotas, unlimited tutoring, and our upcoming Career, Resume &amp;
                Live Startup/Agency Hiring Ecosystem.
              </p>
            </div>

            <div className="inline-flex flex-wrap items-center gap-2 self-start rounded-[12px] border border-[#e4e4e7] bg-white px-3.5 py-2 text-[12px] text-[#3f3f46] lg:self-end">
              <span className="h-2 w-2 rounded-full bg-[#1f9e68]" />
              <span className="font-medium text-[#18181b]">
                Built for Indian Students &amp; Builders
              </span>
              <span className="text-[#d4d4d8]">·</span>
              <span className="font-mono text-[11px] text-[#71717a]">
                UPI · RuPay · Cards
              </span>
            </div>
          </div>

          {/* 3-TIER PRICING CARDS: FREE | MONTHLY PAID | YEARLY CAREER PASS */}
          <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-3">
            {/* TIER 1: FREE STARTER */}
            <div className="flex flex-col rounded-[18px] bg-white p-6 ring-1 ring-inset ring-[#e4e4e7] sm:p-7">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[16px] font-semibold text-[#18181b]">
                  Free Starter
                </span>
                <span className="rounded-full bg-[#f4f4f6] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#52525b]">
                  FREE FOREVER
                </span>
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#5f5f68]">
                Almost the entire THI Skills learning OS free — built so every
                student can start with zero barrier.
              </p>

              <div className="mt-5 flex items-baseline gap-1.5 font-medium tracking-[-0.04em] text-[#18181b] tabular-nums">
                <span className="text-[42px] leading-none">₹0</span>
                <span className="text-[13.5px] font-normal text-[#71717a]">
                  / forever
                </span>
              </div>

              <div className="mt-4 rounded-[10px] border border-[#eceef2] bg-[#f8f9fb] px-3 py-2 font-mono text-[11px] font-semibold text-[#18181b]">
                Up to 10 AI Skill Map Generations
              </div>

              <div className="mt-5 flex-1 space-y-4">
                <div>
                  <div className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#71717a]">
                    Core Platform Included Free
                  </div>
                  <ul className="mt-2.5 space-y-2 text-[13px] text-[#3f3f46]">
                    {[
                      "Up to 10 custom AI skill map generations",
                      "All 5 curated flagship Domain Roadmaps & 5-Tier Visual Blueprints",
                      "Interactive 6-Stage Flow Explainer & searchable Domain Explorer",
                      "Cross-Platform Course Engine (Coursera, Udemy, YouTube, OCW) & Coverage Heatmap",
                      "Segregated Books (with chapters), Articles, Visualizers & Projects",
                      "30-Day Launch Schedule, Daily Routine & Sequence Guardrails",
                      "Cloud Supabase Postgres Workspace & personal mastery tracking",
                      "Starter Gemini 3.5 AI Copilot Tutor conversations",
                    ].map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#104bff]"
                          strokeWidth={1.9}
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-t border-[#f0f0f3] pt-3.5">
                  <div className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#6a4cf5]">
                    Upcoming Free Workspace Perks
                  </div>
                  <ul className="mt-2 space-y-2 text-[12.5px] text-[#52525b]">
                    {[
                      "Basic Project Showcase & shareable THI Skills profile",
                      "Domain-wise skill trend overview & starter resume template",
                    ].map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Sparkles
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6a4cf5]"
                          strokeWidth={1.8}
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <Link
                href="/studio"
                className="mt-7 inline-flex h-[42px] items-center justify-center rounded-[10px] border border-[#e4e4e7] bg-white text-[13.5px] font-semibold text-[#18181b] transition hover:border-[#104bff] hover:text-[#104bff]"
              >
                Start Free — ₹0
              </Link>
            </div>

            {/* TIER 2: PRO MONTHLY (PAID) */}
            <div className="flex flex-col rounded-[18px] bg-white p-6 ring-1 ring-inset ring-[#104bff]/35 shadow-[0_18px_50px_-30px_rgba(16,75,255,0.2)] sm:p-7">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[16px] font-semibold text-[#18181b]">
                  Pro Monthly
                </span>
                <span className="rounded-full bg-[#104bff]/10 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#104bff]">
                  POPULAR
                </span>
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#5f5f68]">
                For serious students, job seekers &amp; builders mastering
                multiple domains and preparing to get hired.
              </p>

              <div className="mt-5 flex items-baseline gap-1.5 font-medium tracking-[-0.04em] text-[#18181b] tabular-nums">
                <span className="text-[42px] leading-none">₹299</span>
                <span className="text-[13.5px] font-normal text-[#71717a]">
                  / month
                </span>
              </div>
              <div className="mt-1 font-mono text-[10.5px] text-[#16794a]">
                Less than ₹10/day · Cancel anytime
              </div>

              <div className="mt-3.5 rounded-[10px] border border-[#104bff]/20 bg-[#f5f8ff] px-3 py-2 font-mono text-[11px] font-semibold text-[#104bff]">
                Up to 100 AI Skill Map Generations / month
              </div>

              <div className="mt-5 flex-1 space-y-4">
                <div>
                  <div className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#71717a]">
                    Everything in Free, Plus
                  </div>
                  <ul className="mt-2.5 space-y-2 text-[13px] text-[#18181b]">
                    {[
                      "Up to 100 custom AI skill map generations every month",
                      "Extended Gemini 3.5 AI Copilot tutoring & DB tool actions",
                      "Multi-domain project & study workspace management",
                      "Deep syllabus gap audits & custom course pairing",
                    ].map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#104bff]"
                          strokeWidth={1.9}
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-t border-[#eceef2] pt-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#6a4cf5]">
                      Upcoming Career &amp; Market Suite
                    </span>
                    <span className="rounded bg-[#6a4cf5]/10 px-1.5 py-0.5 font-mono text-[8.5px] font-semibold text-[#6a4cf5]">
                      INCLUDED SOON
                    </span>
                  </div>
                  <ul className="mt-2 space-y-2 text-[12.5px] text-[#3f3f46]">
                    {[
                      "Real-time Job Trends & domain-wise skill demand analysis",
                      "Auto-filtered jobs ranked by trends, salary bands & your skill fit",
                      "AI Resume Builder auto-synced from mastered phases & projects",
                      "Live Agency, Brand & Startup listings to explore and apply",
                    ].map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Sparkles
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6a4cf5]"
                          strokeWidth={1.8}
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <button
                type="button"
                disabled={checkoutTier !== null}
                onClick={() => handlePlanCheckout("pro_monthly")}
                className="mt-7 inline-flex h-[42px] items-center justify-center gap-1.5 rounded-[10px] bg-[#18181b] text-[13.5px] font-semibold text-white transition hover:bg-[#104bff] disabled:opacity-60"
              >
                {checkoutTier === "pro_monthly" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Starting Razorpay Checkout…
                  </>
                ) : (
                  "Choose Pro Monthly — ₹299/mo"
                )}
              </button>
            </div>

            {/* TIER 3: YEARLY CAREER PASS (BEST VALUE) */}
            <div className="relative flex flex-col rounded-[18px] bg-[#fafcff] p-6 shadow-[0_30px_80px_-36px_rgba(16,75,255,0.32)] ring-2 ring-inset ring-[#104bff] sm:p-7">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[16px] font-semibold text-[#09090b]">
                  Yearly Career Pass
                </span>
                <span className="rounded-full bg-[#104bff] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                  BEST VALUE · SAVE 30%
                </span>
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#52525b]">
                Unlimited learning, AI coaching, portfolio showcase &amp; direct
                hiring channels to startups, brands &amp; agencies.
              </p>

              <div className="mt-5 flex items-baseline gap-2 font-medium tracking-[-0.04em] text-[#09090b] tabular-nums">
                <span className="text-[42px] leading-none">₹2,499</span>
                <span className="text-[13.5px] font-normal text-[#71717a]">
                  / year
                </span>
                <span className="ml-auto rounded-full bg-[#1f9e68]/15 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[#16794a]">
                  ₹208/mo
                </span>
              </div>
              <div className="mt-1 font-mono text-[10.5px] text-[#52525b]">
                Save ₹1,089 vs monthly · Locked early-adopter rate
              </div>

              <div className="mt-3.5 rounded-[10px] bg-[#104bff] px-3 py-2 font-mono text-[11px] font-semibold text-white shadow-sm">
                Unlimited Skill Maps &amp; Unlimited AI Conversations
              </div>

              <div className="mt-5 flex-1 space-y-4">
                <div>
                  <div className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#104bff]">
                    Everything in Pro Monthly, Plus
                  </div>
                  <ul className="mt-2.5 space-y-2 text-[13px] text-[#18181b]">
                    {[
                      "Unlimited AI skill map generations across any career or niche",
                      "Unlimited Gemini 3.5 AI Copilot conversations & personalized mentoring",
                      "Full Workspace Project Manager to organize builds, repos & case studies",
                    ].map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#104bff]"
                          strokeWidth={2}
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-t border-[#104bff]/15 pt-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#104bff]">
                      Priority Career &amp; Direct Hiring Access
                    </span>
                    <span className="rounded bg-[#104bff]/10 px-1.5 py-0.5 font-mono text-[8.5px] font-semibold text-[#104bff]">
                      EARLY ACCESS
                    </span>
                  </div>
                  <ul className="mt-2 space-y-2 text-[12.5px] text-[#18181b]">
                    {[
                      "Direct Apply Channels: showcase your THI Skills projects & apply directly to companies, startups, brands & agencies",
                      "Real-time Agency, Brand & Startup database with live hiring & compensation trends",
                      "Domain-wise Organization Mapping: see exact skills hired by top organizations",
                      "Auto-Bridge Engine: filter high-salary trend jobs → generate missing skill roadmap → build resume → apply directly",
                      "Priority placement alerts & verified proof-of-work portfolio badge",
                    ].map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Sparkles
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#104bff]"
                          strokeWidth={1.9}
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <button
                type="button"
                disabled={checkoutTier !== null}
                onClick={() => handlePlanCheckout("yearly_career")}
                className="mt-7 inline-flex h-[42px] items-center justify-center gap-1.5 rounded-[10px] bg-[#104bff] text-[13.5px] font-semibold text-white shadow-[0_8px_24px_-8px_rgba(16,75,255,0.55)] transition hover:bg-[#0a3ee0] disabled:opacity-60"
              >
                {checkoutTier === "yearly_career" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Starting Razorpay Checkout…
                  </>
                ) : (
                  <>
                    Get Yearly Career Pass — ₹2,499/yr
                    <ArrowRight className="h-4 w-4" strokeWidth={2} />
                  </>
                )}
              </button>
            </div>
          </div>

          {checkoutFeedback && (
            <div
              className={cn(
                "mt-4 rounded-[12px] border px-4 py-3 text-[13px] font-medium",
                checkoutFeedback.type === "success"
                  ? "border-[#1f9e68]/30 bg-[#f2fbf7] text-[#166534]"
                  : "border-red-200 bg-red-50 text-red-700"
              )}
            >
              {checkoutFeedback.text}
            </div>
          )}

          {/* UPCOMING CAREER & HIRING ECOSYSTEM ROADMAP STRIP */}
          <div className="mt-6 rounded-[18px] border border-[#e4e4e7] bg-white p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6a4cf5]">
                  <Sparkles className="h-3.5 w-3.5" />
                  UPCOMING ON THE THI SKILLS ROADMAP · LEARN → BUILD → GET HIRED
                </div>
                <h3 className="mt-1 text-[17px] font-semibold tracking-[-0.02em] text-[#09090b]">
                  From learning any skill to applying directly with verified work
                </h3>
              </div>
              <Link
                href="/studio?tab=architecture"
                className="inline-flex h-8 shrink-0 items-center gap-1.5 self-start rounded-[8px] border border-[#e4e4e7] px-3 text-[12px] font-medium text-[#18181b] transition hover:border-[#104bff] hover:text-[#104bff] sm:self-center"
              >
                Inspect Live System
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.8} />
              </Link>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  tag: "MARKET RADAR",
                  title: "Job Trends & Domain Org Maps",
                  desc: "Auto-filter live job openings by domain, trending skills & salary bands, then map the exact missing skills to learn.",
                },
                {
                  tag: "PORTFOLIO WORKSPACE",
                  title: "Project Manager & Proof-of-Work",
                  desc: "Manage projects, deliverables, and mastered phases inside one workspace designed to showcase your real output.",
                },
                {
                  tag: "AI RESUME STUDIO",
                  title: "ATS Resume Builder",
                  desc: "Generate role-tailored resumes automatically grounded in the skills, syllabi, and projects you completed on THI Skills.",
                },
                {
                  tag: "DIRECT CHANNELS",
                  title: "Startups, Agencies & Brands",
                  desc: "Real-time listings of verified agencies, brands, startups, and companies where you can apply directly with your workspace.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-[12px] border border-[#eceef2] bg-[#fafbfc] p-3.5"
                >
                  <div className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#104bff]">
                    {item.tag}
                  </div>
                  <div className="mt-1 text-[13.5px] font-semibold text-[#18181b]">
                    {item.title}
                  </div>
                  <p className="mt-1 text-[12px] leading-relaxed text-[#5f5f68]">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. FAQ SECTION */}
      <section id="faq" className="bg-white py-24">
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-12 px-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-24">
              <h2 className="text-[30px] font-medium leading-[1.05] tracking-[-0.035em] text-[#18181b] sm:text-[40px]">
                Questions about THI Skills.
              </h2>
              <p className="mt-3 text-[15px] leading-[1.6] text-[#5f5f68]">
                How phased blueprints, cross-platform course scoring, Flow
                Explainer, and your local database work together.
              </p>
            </div>
          </div>

          <div className="divide-y divide-[#e4e4e7] border-y border-[#e4e4e7] lg:col-span-8">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className="py-5">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left"
                  >
                    <span className="text-[15px] font-medium tracking-[-0.01em] text-[#18181b]">
                      {item.q}
                    </span>
                    <Plus
                      className={cn(
                        "h-4 w-4 shrink-0 text-[#71717a] transition-transform duration-200",
                        isOpen && "rotate-45 text-[#104bff]"
                      )}
                      strokeWidth={1.6}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-3 pr-8 text-[14px] leading-[1.65] text-[#5f5f68]">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. FINAL COBALT CTA WITH LIVE INTERACTIVE SKILL GENERATOR */}
      <div className="bg-white px-3 pb-4">
        <section className="relative overflow-hidden rounded-[28px] bg-[#104bff] px-6 py-24 text-center text-white">
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
            viewBox="0 0 1200 500"
            fill="none"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M-100 420 Q 300 220, 620 340 T 1300 210"
              stroke="#4976ff"
              strokeWidth="1.2"
            />
            <path
              d="M-100 360 Q 320 140, 650 280 T 1300 130"
              stroke="#4976ff"
              strokeWidth="1.2"
            />
            <path
              d="M-100 480 Q 350 290, 700 410 T 1300 290"
              stroke="#4976ff"
              strokeWidth="1.2"
            />
          </svg>

          <div className="relative z-10 mx-auto max-w-[700px]">
            <h2 className="text-[32px] font-medium leading-[1] tracking-[-0.045em] text-white sm:text-[52px]">
              What skill do you want to master next?
            </h2>
            <p className="mt-4 text-[16px] leading-[1.55] text-white/85">
              Enter any skill or career role below — THI Skills will generate a
              full 6-phase blueprint, compare courses across platforms, and open
              it inside your Studio immediately.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!ctaSkill.trim() || isGeneratingCta) return;
                setIsGeneratingCta(true);
                generateAndLaunchSkill(ctaSkill, ctaPurpose);
              }}
              className="mx-auto mt-9 max-w-[620px] rounded-[16px] bg-white p-3.5 text-left shadow-[0_30px_80px_-30px_rgba(0,19,92,0.6)]"
            >
              <input
                type="text"
                value={ctaSkill}
                onChange={(e) => setCtaSkill(e.target.value)}
                placeholder="e.g., Rust Systems Engineering, Quantitative Finance, Cybersecurity..."
                className="w-full bg-transparent px-2 py-2 text-[15px] font-medium text-[#18181b] placeholder:text-[#71717a] focus:outline-none"
              />
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#f2f2f4] pt-2.5">
                <div className="flex items-center gap-2 px-1">
                  <Sparkles
                    className="h-3.5 w-3.5 text-[#104bff]"
                    strokeWidth={1.7}
                  />
                  <select
                    aria-label="Select learning purpose for new skill"
                    value={ctaPurpose}
                    onChange={(e) =>
                      setCtaPurpose(e.target.value as LearningPurposeId)
                    }
                    className="rounded-md bg-[#f4f5f8] px-2 py-1 text-[12px] font-medium text-[#18181b] outline-none"
                  >
                    {LEARNING_PURPOSES.map((p) => (
                      <option key={p.id} value={p.id}>
                        Purpose: {p.shortLabel}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={isGeneratingCta || !ctaSkill.trim()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#104bff] px-4 text-[12.5px] font-medium text-white transition hover:bg-[#0a3ee0] disabled:opacity-50"
                >
                  {isGeneratingCta ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Generating…
                    </>
                  ) : (
                    <>
                      Generate Atlas
                      <Send className="h-3.5 w-3.5" strokeWidth={1.8} />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>

      {/* 9. MINIMAL WHITE FOOTER */}
      <footer className="bg-white pb-10 pt-16">
        <div className="mx-auto max-w-[1120px] px-6">
          <div className="grid grid-cols-1 gap-10 pb-12 md:grid-cols-12">
            <div className="md:col-span-5">
              <div className="flex items-center gap-2.5">
                <BrandMark />
                <span className="text-[15px] font-semibold tracking-[-0.02em] text-[#09090b]">
                  THI Skills
                </span>
              </div>
              <div className="mt-4 max-w-[320px] text-[24px] font-medium leading-[1.15] tracking-[-0.03em] text-[#18181b]">
                Any skill into sequenced mastery.
              </div>
              <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#e4e4e7] bg-[#f7f7f8] px-3 py-1 text-[12px] text-[#3f3f46]">
                <span className="h-2 w-2 rounded-full bg-[#1f9e68]" />
                {dbStats.blueprints} Atlases · {dbStats.modules} Topics ·
                Supabase Ready
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 md:col-span-7">
              <div>
                <div className="text-[11.5px] font-medium tracking-[0.02em] text-[#71717a]">
                  Studio Views
                </div>
                <ul className="mt-3 space-y-2.5 text-[13px] text-[#3f3f46]">
                  <li>
                    <Link
                      href="/studio?tab=visual-map"
                      className="hover:text-[#18181b]"
                    >
                      Visual Blueprint
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/studio?tab=flow-explainer"
                      className="hover:text-[#18181b]"
                    >
                      Flow Explainer
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/studio?tab=course-engine"
                      className="hover:text-[#18181b]"
                    >
                      Course Engine
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/studio?tab=ai-chat"
                      className="hover:text-[#18181b]"
                    >
                      AI Copilot
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <div className="text-[11.5px] font-medium tracking-[0.02em] text-[#71717a]">
                  Domain Roadmaps
                </div>
                <ul className="mt-3 space-y-2.5 text-[13px] text-[#3f3f46]">
                  {skills.slice(0, 4).map((s) => (
                    <li key={s.id}>
                      <Link
                        href={`/studio?skill=${encodeURIComponent(s.slug)}&tab=visual-map`}
                        className="hover:text-[#18181b]"
                      >
                        {s.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <div className="text-[11.5px] font-medium tracking-[0.02em] text-[#71717a]">
                  Resources &amp; System
                </div>
                <ul className="mt-3 space-y-2.5 text-[13px] text-[#3f3f46]">
                  <li>
                    <Link
                      href="/studio?tab=resources"
                      className="hover:text-[#18181b]"
                    >
                      Books &amp; Visuals
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/studio?tab=guidance"
                      className="hover:text-[#18181b]"
                    >
                      30-Day Guidance
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/studio?tab=architecture"
                      className="hover:text-[#18181b]"
                    >
                      Agentic AI &amp; DB
                    </Link>
                  </li>
                  <li>
                    <a href="#pricing" className="hover:text-[#18181b]">
                      Pricing (INR)
                    </a>
                  </li>
                </ul>
              </div>

              <div>
                <div className="text-[11.5px] font-medium tracking-[0.02em] text-[#71717a]">
                  Legal &amp; Support
                </div>
                <ul className="mt-3 space-y-2.5 text-[13px] text-[#3f3f46]">
                  <li>
                    <Link href="/terms" className="hover:text-[#18181b]">
                      Terms &amp; Conditions
                    </Link>
                  </li>
                  <li>
                    <Link href="/privacy" className="hover:text-[#18181b]">
                      Privacy Policy
                    </Link>
                  </li>
                  <li>
                    <Link href="/refund" className="hover:text-[#18181b]">
                      Refund Policy
                    </Link>
                  </li>
                  <li>
                    <Link href="/contact" className="hover:text-[#18181b]">
                      Contact Us
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e4e4e7] pt-6 text-[12.5px] text-[#71717a]">
            <span>© 2026 THI Skills — Part of the THI Ecosystem</span>
            <div className="flex flex-wrap items-center gap-4 text-[12px]">
              <Link href="/terms" className="hover:text-[#18181b]">
                Terms
              </Link>
              <Link href="/privacy" className="hover:text-[#18181b]">
                Privacy
              </Link>
              <Link href="/refund" className="hover:text-[#18181b]">
                Refunds
              </Link>
              <Link href="/contact" className="hover:text-[#18181b]">
                Contact
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
