import { generateObject } from "ai";
import { google } from "@ai-sdk/google";
import { openai } from "@ai-sdk/openai";
import { z } from "zod";
import { slugify } from "@/lib/utils";
import {
  DEFAULT_DAILY_ROUTINE,
  type RawBlueprintInput,
} from "@/lib/skill-serializer";
import type {
  AccentTone,
  CoverageLevel,
  LearningPurposeId,
  PurposeTriad,
} from "@/lib/types";

export interface GenerateSkillRequest {
  skillName: string;
  experienceLevel: string;
  purpose: LearningPurposeId;
  dailyHours?: number;
  customGoal?: string;
}

const ToneEnum = z.enum([
  "slate",
  "cobalt",
  "teal",
  "emerald",
  "violet",
  "amber",
  "rose",
]);

const GeneratedBlueprintSchema = z.object({
  domain: z.string(),
  subtitle: z.string(),
  timeline: z.string(),
  sequenceFormula: z.string(),
  sequenceRationale: z.string(),
  pillars: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        color: ToneEnum,
        summary: z.string(),
        topics: z
          .array(
            z.object({
              name: z.string(),
              detail: z.string(),
            })
          )
          .min(3)
          .max(4),
      })
    )
    .length(6),
  phases: z
    .array(
      z.object({
        stageTag: z.string(),
        title: z.string(),
        duration: z.string(),
        color: ToneEnum,
        prerequisiteFrom: z.string(),
        whyNotSkip: z.string(),
        syllabusLabel: z.string(),
        courseTitle: z.string(),
        coursePlatform: z.string(),
        courseUrl: z.string(),
        bookTitle: z.string(),
        bookAuthor: z.string(),
        bookUrl: z.string(),
        visualTitle: z.string(),
        visualPlatform: z.string(),
        visualUrl: z.string(),
        modules: z
          .array(
            z.object({
              code: z.string(),
              title: z.string(),
              concepts: z.string(),
            })
          )
          .min(3)
          .max(5),
      })
    )
    .length(6),
  courses: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        shortTitle: z.string(),
        instructor: z.string(),
        platform: z.enum([
          "Coursera",
          "Udemy",
          "YouTube",
          "University / OCW",
          "Specialized",
        ]),
        platformBadge: z.string(),
        url: z.string(),
        style: z.string(),
        handsOnLabel: z.string(),
        duration: z.string(),
        cost: z.string(),
        bestFor: z.string(),
        coverage: z.number().min(45).max(99),
        depth: z.number().min(45).max(99),
        handsOn: z.number().min(45).max(99),
        visual: z.number().min(45).max(99),
        fitMentalMap: z.number().min(50).max(99),
        fitCareer: z.number().min(50).max(99),
        fitBuilder: z.number().min(50).max(99),
        fitAcademic: z.number().min(50).max(99),
        fitRapid: z.number().min(50).max(99),
        verdictCoverage: z.string(),
        verdictDepth: z.string(),
        verdictStyle: z.string(),
        runnerUpNote: z.string(),
      })
    )
    .min(4)
    .max(5),
  books: z
    .array(
      z.object({
        title: z.string(),
        provider: z.string(),
        cost: z.string(),
        phase: z.string(),
        purposeFit: z.string(),
        desc: z.string(),
        url: z.string(),
        chaptersSummary: z.array(z.string()).min(2).max(4),
      })
    )
    .min(2)
    .max(3),
  articles: z
    .array(
      z.object({
        title: z.string(),
        provider: z.string(),
        phase: z.string(),
        purposeFit: z.string(),
        desc: z.string(),
        url: z.string(),
      })
    )
    .min(2)
    .max(3),
  visualTools: z
    .array(
      z.object({
        title: z.string(),
        provider: z.string(),
        phase: z.string(),
        desc: z.string(),
        url: z.string(),
      })
    )
    .min(2)
    .max(4),
  schedule30Days: z
    .array(
      z.object({
        period: z.string(),
        primary: z.string(),
        parallel: z.string(),
      })
    )
    .length(6),
});

export const GEMINI_MODEL_ID =
  process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";

export function getActiveAiRuntimeInfo() {
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim()) {
    return {
      mode: "LLM" as const,
      provider: "Google Gemini",
      model: GEMINI_MODEL_ID,
      sdk: "Vercel AI SDK v4 + Zod Tool Orchestrator",
    };
  }
  if (process.env.OPENAI_API_KEY?.trim()) {
    return {
      mode: "LLM" as const,
      provider: "OpenAI",
      model: "gpt-4o-mini",
      sdk: "Vercel AI SDK v4 + Zod Tool Orchestrator",
    };
  }
  return {
    mode: "SYNTHESIS_ENGINE" as const,
    provider: "THI Local Domain Synthesis Engine",
    model: "Deterministic Multi-Archetype Curriculum Graph",
    sdk: "Vercel AI SDK v4 (Ready for Gemini / OpenAI key in .env)",
  };
}

export async function generateSkillBlueprint(
  req: GenerateSkillRequest
): Promise<RawBlueprintInput> {
  const cleanName = req.skillName.trim().replace(/\s+/g, " ");
  const hasGoogle = Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim());
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY?.trim());

  if (hasGoogle || hasOpenAI) {
    try {
      const model = hasGoogle
        ? google(GEMINI_MODEL_ID)
        : openai("gpt-4o-mini");

      const { object } = await generateObject({
        model,
        schema: GeneratedBlueprintSchema,
        prompt: `You are THI Skills — an elite curriculum architect, syllabus analyst, and learning systems designer.

SKILL OR CAREER ROLE TO MAP: "${cleanName}"
LEARNER EXPERIENCE LEVEL: "${req.experienceLevel}"
PRIMARY LEARNING PURPOSE: "${req.purpose}"
CUSTOM GOAL CONTEXT: "${req.customGoal || "Master the full territory from first principles to production execution"}"

Design a complete, realistic, deeply structured learning blueprint:
1. Build 6 foundational Knowledge Map pillars that map the entire territory before touching tools.
2. Build 6 strictly sequenced learning phases (Phase 01 -> Phase 06) explaining exact prerequisites, why skipping breaks downstream skills, paired course/book/visualizer, and 3-5 detailed syllabus modules each.
3. Compare 4-5 real, recognizable courses across distinct platforms (University / OCW, Coursera, Udemy, YouTube, Specialized) with honest scores (coverage, depth, handsOn, visual, and 5 purposeFit scores) and clear verdicts.
4. Provide segregated canonical Books (with chapter-by-chapter summaries), high-signal Articles, Interactive Visualizers, and a 6-block 30-day launch schedule.
Use real, valid HTTPS URLs to well-known platforms/docs whenever possible.`,
      });

      return assembleFromLlmObject(cleanName, req, object);
    } catch (err) {
      console.warn(
        "[THI SkillAtlas] Live LLM skill generation failed, using Domain Synthesis Engine:",
        err
      );
    }
  }

  return synthesizeSkillBlueprintLocally(cleanName, req);
}

function assembleFromLlmObject(
  cleanName: string,
  req: GenerateSkillRequest,
  obj: z.infer<typeof GeneratedBlueprintSchema>
): RawBlueprintInput {
  const monogram = cleanName
    .split(/\s+/)
    .map((w) => w[0] || "")
    .join("")
    .toUpperCase()
    .slice(0, 4);

  const phases = obj.phases.map((p, idx) => ({
    id: `phase-${idx + 1}`,
    stageTag: p.stageTag,
    title: p.title,
    duration: p.duration,
    color: p.color,
    prerequisiteFrom: p.prerequisiteFrom,
    whyNotSkip: p.whyNotSkip,
    syllabusLabel: p.syllabusLabel,
    pairedResources: {
      course: {
        title: p.courseTitle,
        platform: p.coursePlatform,
        url: p.courseUrl,
      },
      book: {
        title: p.bookTitle,
        author: p.bookAuthor,
        monogram: monogram || "BK",
        color: p.color,
        url: p.bookUrl,
      },
      visual: {
        title: p.visualTitle,
        platform: p.visualPlatform,
        url: p.visualUrl,
      },
    },
    modules: p.modules,
  }));

  const courses = obj.courses.map((c, idx) => ({
    id: slugify(c.id || c.shortTitle) || `course-${idx + 1}`,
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
      coverage: c.coverage,
      depth: c.depth,
      handsOn: c.handsOn,
      visual: c.visual,
    },
    purposeFit: {
      "mental-map": c.fitMentalMap,
      career: c.fitCareer,
      builder: c.fitBuilder,
      academic: c.fitAcademic,
      rapid: c.fitRapid,
    },
    verdict: {
      coverage: c.verdictCoverage,
      depth: c.verdictDepth,
      style: c.verdictStyle,
    },
    runnerUpNote: c.runnerUpNote,
  }));

  const heatmapTopics = obj.pillars.map((pillar, pIdx) => {
    const coverage: Record<string, CoverageLevel> = {};
    courses.forEach((course, cIdx) => {
      const score =
        (course.metrics.coverage + course.metrics.depth) / 2 -
        Math.abs(pIdx - cIdx) * 6;
      coverage[course.id] =
        score >= 82 ? "deep" : score >= 70 ? "core" : score >= 58 ? "brief" : "none";
    });
    return {
      topic: `${pillar.name} (${pillar.topics[0]?.name ?? "Core"})`,
      coverage,
    };
  });

  function pickTriad(purpose: LearningPurposeId, note: string): PurposeTriad {
    const sorted = [...courses].sort(
      (a, b) => b.purposeFit[purpose] - a.purposeFit[purpose]
    );
    const bestCourse = sorted[0] ?? courses[0];
    const bestBook = obj.books[0];
    const bestVisual = obj.visualTools[0];
    return {
      note,
      course: {
        role: "PRIMARY COURSE",
        title: bestCourse.title,
        provider: bestCourse.platformBadge,
        monogram: monogram || "CRS",
        kicker: bestCourse.platform.toUpperCase(),
        color: "cobalt",
        why: bestCourse.verdict.coverage,
        url: bestCourse.url,
      },
      book: {
        role: "PRIMARY BOOK",
        title: bestBook?.title ?? `${cleanName}: Canonical Reference`,
        provider: bestBook?.provider ?? "Curated Textbook",
        monogram: "BOOK",
        kicker: "CANONICAL",
        color: "violet",
        why: bestBook?.desc ?? "Structured conceptual spine for deep mastery.",
        url: bestBook?.url ?? bestCourse.url,
      },
      visual: {
        role: "VISUAL COMPANION",
        title: bestVisual?.title ?? `${cleanName} Interactive Sandbox`,
        provider: bestVisual?.provider ?? "Visual Companion",
        monogram: "VIS",
        kicker: "INTERACTIVE",
        color: "teal",
        why: bestVisual?.desc ?? "Interactive exploration of core mechanics.",
        url: bestVisual?.url ?? bestCourse.url,
      },
    };
  }

  const resources = [
    ...courses.map((c, idx) => ({
      category: "course" as const,
      title: c.title,
      provider: c.platformBadge,
      cost: c.cost,
      phase: `Phase 0${Math.min(idx + 1, 6)}`,
      purposeFit: c.bestFor,
      color: (["cobalt", "violet", "emerald", "amber", "teal"][idx % 5] ??
        "cobalt") as AccentTone,
      monogram: c.shortTitle.slice(0, 4).toUpperCase(),
      desc: c.verdict.coverage,
      url: c.url,
    })),
    ...obj.books.map((b, idx) => ({
      category: "book" as const,
      title: b.title,
      provider: b.provider,
      cost: b.cost,
      phase: b.phase,
      purposeFit: b.purposeFit,
      color: (["slate", "violet", "emerald"][idx % 3] ?? "slate") as AccentTone,
      monogram: monogram || "BK",
      desc: b.desc,
      url: b.url,
      chaptersSummary: b.chaptersSummary,
    })),
    ...obj.articles.map((a) => ({
      category: "article" as const,
      title: a.title,
      provider: a.provider,
      cost: "Free",
      phase: a.phase,
      purposeFit: a.purposeFit,
      color: "teal" as AccentTone,
      desc: a.desc,
      url: a.url,
    })),
    ...obj.visualTools.map((v, idx) => ({
      category: "visual" as const,
      title: v.title,
      provider: v.provider,
      cost: "Free",
      phase: v.phase,
      purposeFit: "Mental Map",
      visualMotif: ["nodes", "grid", "waves", "curve"][idx % 4],
      desc: v.desc,
      url: v.url,
    })),
    {
      category: "project" as const,
      title: `${cleanName} End-to-End Capstone Build`,
      provider: "Self-Directed Portfolio Project",
      cost: "Free",
      phase: "Phase 05–06",
      purposeFit: "Career Mastery",
      color: "amber" as AccentTone,
      desc: `Synthesize all 6 phases of ${cleanName} into a documented, measurable real-world artifact with trade-off notes.`,
      url: courses[0]?.url ?? "https://github.com",
    },
  ];

  return {
    slug: slugify(cleanName),
    isCustom: true,
    generationMode: "LLM",
    experienceLevel: req.experienceLevel,
    selectedPurpose: req.purpose,
    dailyHours: req.dailyHours ?? 3,
    domain: obj.domain.toUpperCase(),
    title: cleanName,
    subtitle: obj.subtitle,
    timeline: obj.timeline,
    sequencePhilosophy: {
      formula: obj.sequenceFormula,
      rationale: obj.sequenceRationale,
    },
    purposeTriads: {
      "mental-map": pickTriad(
        "mental-map",
        `Balanced for full-landscape intuition across ${cleanName}.`
      ),
      career: pickTriad(
        "career",
        `Structured for job-ready portfolio depth in ${cleanName}.`
      ),
      builder: pickTriad(
        "builder",
        `Code-first implementation path for ${cleanName}.`
      ),
      academic: pickTriad(
        "academic",
        `Grounded in first-principles specifications and deep theory.`
      ),
      rapid: pickTriad(
        "rapid",
        `High-signal 30-day literacy across ${cleanName} terminology and workflows.`
      ),
    },
    knowledgeMap: {
      title: `${cleanName} — Complete Foundational Knowledge Map`,
      caveat: `AI-synthesized foundational architecture tailored for ${req.experienceLevel} learners.`,
      pillars: obj.pillars.map((p, idx) => ({
        ...p,
        phaseId: `phase-${idx + 1}`,
        topics: p.topics.map((t) => ({
          ...t,
          phaseId: `phase-${idx + 1}`,
        })),
      })),
    },
    progressionFlow: {
      title: `How the Layers Connect — ${cleanName} Mastery Sequence`,
      caveat:
        "Intentional sequence from conceptual first principles to production-grade synthesis.",
      layers: phases.map((p, idx) => ({
        num: `0${idx + 1}`,
        name: obj.pillars[idx]?.name ?? p.title,
        concepts: p.modules.map((m) => m.title).join(", "),
        pairing: `${p.pairedResources.course.title} + ${p.pairedResources.book.title}`,
        color: p.color,
        phaseId: p.id,
      })),
    },
    phases,
    courses,
    heatmapTopics,
    resources,
    decisionMatrix: courses.slice(0, 4).map((c) => ({
      requirement: `I want ${c.bestFor.toLowerCase()} in ${cleanName}`,
      recommendation: `${c.title} (${c.platformBadge})`,
      url: c.url,
    })),
    schedule30Days: obj.schedule30Days,
    dailyRoutine: DEFAULT_DAILY_ROUTINE,
    guardrails: [
      {
        tag: "PROTOCOL 01",
        title: "The Triad Rule",
        body: `Pair 1 structured course + 1 canonical book/spec + 1 interactive sandbox in every phase of ${cleanName}.`,
      },
      {
        tag: "PROTOCOL 02",
        title: "Advancement Checkpoint",
        body: "Before advancing to the next phase, sketch the concept map from memory, complete one unassisted artifact, and check off every syllabus module.",
      },
      {
        tag: "PROTOCOL 03",
        title: "Avoiding Tutorial Hell",
        body: `Once Phases 1–3 are locked in, shift at least 50% of daily time from passive lectures to building your own ${cleanName} capstone.`,
      },
    ],
  };
}

interface ArchetypeTemplate {
  domain: string;
  timeline: string;
  pillarNames: [string, string, string, string, string, string];
  pillarSubtopics: [string[], string[], string[], string[], string[], string[]];
  courseProviders: Array<{
    platform: "University / OCW" | "Coursera" | "Udemy" | "YouTube" | "Specialized";
    badge: string;
    style: string;
    cost: string;
    duration: string;
    urlPrefix: string;
    instructor: string;
  }>;
  bookTitle: (name: string) => string;
  bookAuthor: string;
  visualTools: Array<{ title: string; provider: string; url: string; motif: string }>;
}

function detectArchetype(name: string): ArchetypeTemplate {
  const lower = name.toLowerCase();

  if (
    /rust|c\+\+|go|golang|system|os|compiler|embedded|kernel|distributed|backend|java|ios|swift|android|kotlin/.test(
      lower
    )
  ) {
    return {
      domain: "SYSTEMS & SOFTWARE ENGINEERING",
      timeline: "14–18 Weeks",
      pillarNames: [
        "Language & Memory Model",
        "Data Structures & Ownership",
        "Concurrency & Async I/O",
        "Architecture & Testing",
        "Performance & Diagnostics",
        "Production Deployment",
      ],
      pillarSubtopics: [
        ["Type System & Primitives", "Stack vs. Heap Allocation", "Tooling & Build System", "Error Handling Patterns"],
        ["Collections & Slices", "Traits / Interfaces & Generics", "Memory Safety & Lifetimes", "Zero-Cost Abstractions"],
        ["Threads & Message Passing", "Async Runtimes & Futures", "Lock-Free & Mutex Patterns", "Backpressure & Timeouts"],
        ["Modular Package Design", "Unit & Property Testing", "API & Protocol Contracts", "Dependency Boundaries"],
        ["CPU & Memory Profiling", "Benchmarking & Flamegraphs", "Cache Locality & Allocations", "Debugging Toolchains"],
        ["Observability & Tracing", "Cross-Compilation & CI", "Container Packaging", "Reliability & Graceful Shutdown"],
      ],
      courseProviders: [
        {
          platform: "University / OCW",
          badge: "Official Docs / MIT OCW",
          style: "Canonical Specification + Exercises",
          cost: "Free",
          duration: "6–8 Weeks",
          urlPrefix: "https://ocw.mit.edu/search/?q=",
          instructor: "University / Core Language Team",
        },
        {
          platform: "Coursera",
          badge: "Coursera Specialization",
          style: "Structured Modules + Graded Labs",
          cost: "Audit Free / $49 mo",
          duration: "8–10 Weeks",
          urlPrefix: "https://www.coursera.org/search?query=",
          instructor: "Industry & University Faculty",
        },
        {
          platform: "Udemy",
          badge: "Udemy Bootcamp",
          style: "Project-First Code-Along",
          cost: "Paid (~$15–$25 sale)",
          duration: "32h Video",
          urlPrefix: "https://www.udemy.com/courses/search/?q=",
          instructor: "Senior Systems Practitioner",
        },
        {
          platform: "YouTube",
          badge: "YouTube (Free)",
          style: "Deep-Dive Live Coding & Internals",
          cost: "Free",
          duration: "16h Series",
          urlPrefix: "https://www.youtube.com/results?search_query=",
          instructor: "Systems Engineering Educators",
        },
      ],
      bookTitle: (n) => `Programming ${n}: Systems Architecture & Idiomatic Patterns`,
      bookAuthor: "O'Reilly & Official Core Maintainers",
      visualTools: [
        { title: "Compiler Explorer (Godbolt)", provider: "Matt Godbolt", url: "https://godbolt.org/", motif: "matrix" },
        { title: "VisuAlgo — Interactive Data Structures", provider: "NUS Computing", url: "https://visualgo.net/", motif: "nodes" },
        { title: "Excalidraw Systems Diagrammer", provider: "Excalidraw", url: "https://excalidraw.com/", motif: "grid" },
      ],
    };
  }

  if (
    /finance|quant|trading|invest|econ|account|valuation|crypto|stock|risk|portfolio/.test(
      lower
    )
  ) {
    return {
      domain: "QUANTITATIVE FINANCE & MARKETS",
      timeline: "14–20 Weeks",
      pillarNames: [
        "Financial Statements & Market Mechanics",
        "Probability, Stochastic Math & Statistics",
        "Asset Pricing & Valuation Models",
        "Portfolio Optimization & Risk",
        "Algorithmic & Quantitative Modeling",
        "Backtesting & Execution Discipline",
      ],
      pillarSubtopics: [
        ["Order Books & Market Microstructure", "Cash Flow & Balance Sheets", "Time Value of Money", "Asset Classes & Liquidity"],
        ["Distributions & Fat Tails", "Time-Series & Volatility", "Regression & Factor Analysis", "Monte Carlo Simulation"],
        ["DCF & Intrinsic Valuation", "CAPM & Fama-French Factors", "Derivatives & Black-Scholes", "Fixed Income & Yield Curves"],
        ["Mean-Variance Optimization", "VaR, CVaR & Drawdown Control", "Position Sizing & Kelly Criterion", "Hedging & Correlation Regimes"],
        ["Signal Research & Alpha Decay", "Python/Pandas Quant Stack", "Feature Hygiene & Lookahead Bias", "Statistical Arbitrage Basics"],
        ["Slippage & Transaction Costs", "Walk-Forward Validation", "Paper Trading Telemetry", "Risk Limits & Post-Mortems"],
      ],
      courseProviders: [
        {
          platform: "University / OCW",
          badge: "NYU Stern / MIT OCW",
          style: "Academic Rigor + Real Valuation Models",
          cost: "Free",
          duration: "10 Weeks",
          urlPrefix: "https://ocw.mit.edu/search/?q=",
          instructor: "Aswath Damodaran / MIT Sloan",
        },
        {
          platform: "Coursera",
          badge: "Coursera / Columbia / Yale",
          style: "Structured Quant & Finance Track",
          cost: "Audit Free / $49 mo",
          duration: "8–12 Weeks",
          urlPrefix: "https://www.coursera.org/search?query=",
          instructor: "University Finance Faculty",
        },
        {
          platform: "Udemy",
          badge: "Udemy Python Quant Lab",
          style: "Hands-On Notebooks & Strategy Builds",
          cost: "Paid (~$15–$25 sale)",
          duration: "28h Video",
          urlPrefix: "https://www.udemy.com/courses/search/?q=",
          instructor: "Applied Quant Practitioners",
        },
        {
          platform: "YouTube",
          badge: "YouTube (Free)",
          style: "Visual Market Intuition & Case Studies",
          cost: "Free",
          duration: "14h Curated Playlist",
          urlPrefix: "https://www.youtube.com/results?search_query=",
          instructor: "Finance & Quant Educators",
        },
      ],
      bookTitle: (n) => `${n}: Quantitative Foundations, Valuation & Risk`,
      bookAuthor: "Damodaran, Hull & López de Prado Curated Track",
      visualTools: [
        { title: "Seeing Theory — Probability & Risk", provider: "Brown University", url: "https://seeing-theory.brown.edu/", motif: "curve" },
        { title: "TradingView Interactive Charts", provider: "TradingView", url: "https://www.tradingview.com/", motif: "waves" },
        { title: "QuantConnect Strategy Lab", provider: "QuantConnect", url: "https://www.quantconnect.com/", motif: "grid" },
      ],
    };
  }

  if (
    /security|cyber|hack|pentest|network|infosec|soc|forensic|cloud sec/.test(
      lower
    )
  ) {
    return {
      domain: "CYBERSECURITY & DEFENSIVE SYSTEMS",
      timeline: "14–18 Weeks",
      pillarNames: [
        "Networking, Linux & OS Internals",
        "Threat Modeling & Cryptography",
        "Web & Application Security",
        "Offensive Enumeration & Pentesting",
        "Detection Engineering & Blue Team",
        "Incident Response & Cloud Hardening",
      ],
      pillarSubtopics: [
        ["TCP/IP, DNS & TLS Handshakes", "Linux Permissions & Processes", "Packet Analysis (Wireshark)", "Identity & Active Directory"],
        ["STRIDE Threat Modeling", "Symmetric vs. Asymmetric Crypto", "PKI & Certificate Chains", "Least Privilege & Zero Trust"],
        ["OWASP Top 10 Mechanics", "AuthN/AuthZ & Session Flaws", "Injection & SSRF Defenses", "API Security Hardening"],
        ["Reconnaissance & Scanning", "Privilege Escalation Paths", "Burp Suite Proxy Labs", "Responsible Reporting"],
        ["SIEM & Log Correlation", "Sigma & YARA Detection Rules", "Endpoint Telemetry (EDR)", "MITRE ATT&CK Mapping"],
        ["Containment & Forensics", "IAM & Cloud Posture (CSPM)", "Container & Supply Chain Security", "Tabletop Drills"],
      ],
      courseProviders: [
        {
          platform: "Specialized",
          badge: "PortSwigger / TryHackMe",
          style: "Interactive Browser Exploitation Labs",
          cost: "Free / Freemium",
          duration: "8–12 Weeks",
          urlPrefix: "https://portswigger.net/web-security#",
          instructor: "PortSwigger Research & Lab Authors",
        },
        {
          platform: "Coursera",
          badge: "Coursera / Google Cybersecurity",
          style: "Structured Industry Certificate Track",
          cost: "Audit Free / $49 mo",
          duration: "10 Weeks",
          urlPrefix: "https://www.coursera.org/search?query=",
          instructor: "Google Security Engineers",
        },
        {
          platform: "Udemy",
          badge: "Udemy Practical Security",
          style: "Hands-On Virtual Lab Walkthroughs",
          cost: "Paid (~$15–$25 sale)",
          duration: "35h Video",
          urlPrefix: "https://www.udemy.com/courses/search/?q=",
          instructor: "Certified Security Practitioners",
        },
        {
          platform: "YouTube",
          badge: "YouTube (Free)",
          style: "Live CTF Walkthroughs & Network Deep Dives",
          cost: "Free",
          duration: "20h Series",
          urlPrefix: "https://www.youtube.com/results?search_query=",
          instructor: "Practical InfoSec Educators",
        },
      ],
      bookTitle: (n) => `${n}: Web Application, Network & Defensive Playbook`,
      bookAuthor: "OWASP, Stuttard & Defensive Engineering Track",
      visualTools: [
        { title: "MITRE ATT&CK Navigator", provider: "MITRE Corporation", url: "https://mitre-attack.github.io/attack-navigator/", motif: "matrix" },
        { title: "PortSwigger Web Security Academy Labs", provider: "PortSwigger", url: "https://portswigger.net/web-security", motif: "nodes" },
        { title: "CyberChef Interactive Data Lab", provider: "GCHQ Open Source", url: "https://gchq.github.io/CyberChef/", motif: "grid" },
      ],
    };
  }

  if (
    /market|growth|seo|sales|product manag|copywrit|brand|business|startup|content|creator/.test(
      lower
    )
  ) {
    return {
      domain: "GROWTH, STRATEGY & DISTRIBUTION",
      timeline: "10–14 Weeks",
      pillarNames: [
        "Customer Psychology & Positioning",
        "Funnel Economics & Analytics",
        "Acquisition Channels (Organic & Paid)",
        "Conversion & Copywriting Systems",
        "Retention, Lifecycle & Loops",
        "Experimentation & Revenue Scaling",
      ],
      pillarSubtopics: [
        ["ICP Research & Jobs-to-be-Done", "Category Positioning & Messaging", "Offer Architecture & Pricing", "Competitive Moat Mapping"],
        ["CAC, LTV & Payback Math", "Attribution & Event Tracking", "Cohort Retention Curves", "North Star Metric Trees"],
        ["SEO & Content Distribution", "Paid Acquisition Mechanics", "Outbound & Partnership Loops", "Community & Creator Leverage"],
        ["Landing Page Information Hierarchy", "Direct-Response Copywriting", "Onboarding Activation Flows", "Objection Handling"],
        ["Email & Lifecycle Automation", "Habit Loops & Product-Led Growth", "Referral Mechanics", "Churn Diagnostics"],
        ["A/B Testing & Statistical Rigor", "Growth Sprints & Prioritization", "Channel Diversification", "Playbook Documentation"],
      ],
      courseProviders: [
        {
          platform: "Specialized",
          badge: "Reforge / Demand Curve",
          style: "Operator Playbooks & Teardowns",
          cost: "Free Playbooks / Paid Cohort",
          duration: "6–8 Weeks",
          urlPrefix: "https://www.demandcurve.com/playbooks#",
          instructor: "Startup Growth Operators",
        },
        {
          platform: "Coursera",
          badge: "Coursera / Wharton / Google",
          style: "Structured Strategy & Analytics",
          cost: "Audit Free / $49 mo",
          duration: "8 Weeks",
          urlPrefix: "https://www.coursera.org/search?query=",
          instructor: "Wharton & Industry Faculty",
        },
        {
          platform: "Udemy",
          badge: "Udemy Applied Bootcamp",
          style: "Tactical Tool Walkthroughs & Campaigns",
          cost: "Paid (~$15–$25 sale)",
          duration: "24h Video",
          urlPrefix: "https://www.udemy.com/courses/search/?q=",
          instructor: "Growth Practitioners",
        },
        {
          platform: "YouTube",
          badge: "YouTube (Free)",
          style: "Live Teardowns & Case Studies",
          cost: "Free",
          duration: "12h Series",
          urlPrefix: "https://www.youtube.com/results?search_query=",
          instructor: "Founders & Growth Strategists",
        },
      ],
      bookTitle: (n) => `${n}: Positioning, Distribution & Compounding Loops`,
      bookAuthor: "Dunford, Weinberg & Modern Growth Playbooks",
      visualTools: [
        { title: "Excalidraw Growth Loop Mapper", provider: "Excalidraw", url: "https://excalidraw.com/", motif: "nodes" },
        { title: "Evan Miller A/B Test Visualizer", provider: "Evan Miller", url: "https://www.evanmiller.org/ab-testing/", motif: "curve" },
        { title: "Google Analytics Demo Account", provider: "Google", url: "https://support.google.com/analytics/answer/6367342", motif: "grid" },
      ],
    };
  }

  return {
    domain: "DOMAIN MASTERY & APPLIED CRAFT",
    timeline: "12–16 Weeks",
    pillarNames: [
      "First-Principles Mental Map",
      "Core Mechanics & Vocabulary",
      "Tooling & Core Workflow",
      "Applied Execution & Patterns",
      "System Trade-Offs & Quality",
      "Capstone Mastery & Synthesis",
    ],
    pillarSubtopics: [
      ["Domain Landscape & Sub-Fields", "Mental Models & Core Abstractions", "Historical Evolution & Why It Exists", "Evaluating Good vs. Weak Work"],
      ["Foundational Principles", "Key Terminology & Frameworks", "Diagnostic & Analytical Thinking", "Common Pitfalls & Anti-Patterns"],
      ["Environment & Toolchain Setup", "Daily Repeatable Workflows", "Primary Documentation Fluency", "Rapid Feedback Loops"],
      ["Guided End-to-End Implementation", "Breaking Down Real Problems", "Debugging & Iteration Cycles", "Delivering Measurable Outputs"],
      ["Edge Cases & Quality Standards", "Performance & Scalability Trade-Offs", "Peer Review & Critique Criteria", "Reusable Templates & Systems"],
      ["Independent Capstone Architecture", "Public Documentation & Case Study", "Portfolio & Proof of Work", "Vertical Specialization Strategy"],
    ],
    courseProviders: [
      {
        platform: "University / OCW",
        badge: "University / OCW",
        style: "First-Principles Lectures + Problem Sets",
        cost: "Free",
        duration: "6–8 Weeks",
        urlPrefix: "https://ocw.mit.edu/search/?q=",
        instructor: "University Faculty",
      },
      {
        platform: "Coursera",
        badge: "Coursera Specialization",
        style: "Structured Career Track + Peer Projects",
        cost: "Audit Free / $49 mo",
        duration: "8–12 Weeks",
        urlPrefix: "https://www.coursera.org/search?query=",
        instructor: "Leading Industry & Academic Instructors",
      },
      {
        platform: "Udemy",
        badge: "Udemy Hands-On Bootcamp",
        style: "Code-Along / Build-Along Practical Series",
        cost: "Paid (~$15–$25 sale)",
        duration: "30h Video",
        urlPrefix: "https://www.udemy.com/courses/search/?q=",
        instructor: "Senior Domain Practitioners",
      },
      {
        platform: "YouTube",
        badge: "YouTube (Free)",
        style: "Visual Intuition + Fast-Paced Walkthroughs",
        cost: "Free",
        duration: "14h Curated Series",
        urlPrefix: "https://www.youtube.com/results?search_query=",
        instructor: "Top Independent Educators",
      },
    ],
    bookTitle: (n) => `${n}: Canonical Foundations & Applied Practice`,
    bookAuthor: "Curated Textbook & Primary Spec Track",
    visualTools: [
      { title: "Excalidraw Interactive Concept Mapper", provider: "Excalidraw", url: "https://excalidraw.com/", motif: "nodes" },
      { title: "Roadmap.sh Visual Explorer", provider: "roadmap.sh", url: "https://roadmap.sh/", motif: "grid" },
      { title: "Interactive Sandbox & Scratchpad", provider: "Browser Workbench", url: "https://stackblitz.com/", motif: "waves" },
    ],
  };
}

function synthesizeSkillBlueprintLocally(
  cleanName: string,
  req: GenerateSkillRequest
): RawBlueprintInput {
  const arch = detectArchetype(cleanName);
  const encoded = encodeURIComponent(cleanName);
  const colors: AccentTone[] = [
    "slate",
    "teal",
    "cobalt",
    "emerald",
    "violet",
    "amber",
  ];
  const monogram =
    cleanName
      .split(/\s+/)
      .map((w) => w[0] || "")
      .join("")
      .toUpperCase()
      .slice(0, 4) || "SKL";

  const paceNote =
    req.experienceLevel === "Switching from Adjacent Role"
      ? "Accelerated for adjacent professionals: compress basic orientation and focus deeply on idiomatic mechanics and architecture."
      : req.experienceLevel === "Some Basics"
        ? "Calibrated to bridge foundational familiarity into structured systems thinking and production quality."
        : "Designed from zero-prerequisite first principles so every advanced concept clicks cleanly.";

  const courses = arch.courseProviders.map((prov, idx) => {
    const presets = [
      {
        shortSuffix: "Foundations OCW",
        title: `${cleanName}: First-Principles & Core Theory`,
        handsOn: "Structured problem sets & conceptual derivations",
        bestFor: "Mental Map & Academic Depth",
        metrics: { coverage: 91, depth: 92, handsOn: 80, visual: 86 },
        purposeFit: {
          "mental-map": 95,
          career: 82,
          builder: 80,
          academic: 97,
          rapid: 78,
        },
        verdict: {
          coverage: `Maps the full conceptual foundations of ${cleanName} systematically before diving into transient tooling.`,
          depth: "High first-principles clarity explaining why core abstractions work and where they break.",
          style: "Structured university-grade lectures paired with graded reasoning exercises.",
        },
        runnerUpNote: `Switch to the Coursera track if you want guided career credentials, or Udemy/YouTube for rapid project execution.`,
      },
      {
        shortSuffix: "Career Specialization",
        title: `${cleanName} Professional Specialization`,
        handsOn: "Guided labs + peer-reviewed portfolio capstone",
        bestFor: "Career & Job-Ready Mastery",
        metrics: { coverage: 89, depth: 82, handsOn: 86, visual: 84 },
        purposeFit: {
          "mental-map": 86,
          career: 96,
          builder: 84,
          academic: 80,
          rapid: 85,
        },
        verdict: {
          coverage: `Balanced end-to-end syllabus aligning core ${cleanName} concepts with hiring standards and portfolio deliverables.`,
          depth: "Solid applied depth with real-world case studies and structured milestone checks.",
          style: "Modular weekly lessons with auto-graded labs and portfolio-ready checkpoints.",
        },
        runnerUpNote: "Pair with the canonical textbook for deeper theoretical proofs and edge-case reasoning.",
      },
      {
        shortSuffix: "Hands-On Bootcamp",
        title: `Complete ${cleanName} Project Bootcamp`,
        handsOn: "4–6 end-to-end practical builds from scratch",
        bestFor: "Hands-On Builder & Applied Shipping",
        metrics: { coverage: 80, depth: 72, handsOn: 95, visual: 82 },
        purposeFit: {
          "mental-map": 76,
          career: 86,
          builder: 96,
          academic: 66,
          rapid: 86,
        },
        verdict: {
          coverage: `Focuses tightly on the practical workflows, tooling, and real builds required to ship ${cleanName} work.`,
          depth: "Pragmatic engineering focus; lighter on formal theory but rich in troubleshooting real errors.",
          style: "Fast-paced build-along walkthroughs with complete project repositories.",
        },
        runnerUpNote: "Supplement with the University/OCW track once you want stronger architectural first principles.",
      },
      {
        shortSuffix: "Visual Deep Dive",
        title: `${cleanName} Visual Crash Course & Walkthroughs`,
        handsOn: "Compact mini-demos & live teardowns",
        bestFor: "30-Day Rapid Literacy & Visual Intuition",
        metrics: { coverage: 75, depth: 74, handsOn: 78, visual: 95 },
        purposeFit: {
          "mental-map": 90,
          career: 76,
          builder: 82,
          academic: 70,
          rapid: 96,
        },
        verdict: {
          coverage: `Distills high-leverage ${cleanName} terminology, architecture diagrams, and mental models in minimal time.`,
          depth: "Optimized for fast intuition and decision fluency rather than exhaustive syllabus completeness.",
          style: "Crisp visual explainers, whiteboard diagrams, and real-world teardowns.",
        },
        runnerUpNote: "Transition to Coursera or the Project Bootcamp once you are ready for deep hands-on mastery.",
      },
    ];
    const preset = presets[idx] ?? presets[0];
    return {
      id: `course-${idx + 1}`,
      title: preset.title,
      shortTitle: `${cleanName.split(" ")[0]} ${preset.shortSuffix}`,
      instructor: prov.instructor,
      platform: prov.platform,
      platformBadge: prov.badge,
      url: `${prov.urlPrefix}${encoded}`,
      style: prov.style,
      handsOnLabel: preset.handsOn,
      duration: prov.duration,
      cost: prov.cost,
      bestFor: preset.bestFor,
      metrics: preset.metrics,
      purposeFit: preset.purposeFit,
      verdict: preset.verdict,
      runnerUpNote: preset.runnerUpNote,
    };
  });

  const pillars = arch.pillarNames.map((pName, idx) => ({
    id: `pillar-${idx + 1}`,
    name: pName,
    color: colors[idx],
    phaseId: `phase-${idx + 1}`,
    summary: `Foundational mastery of ${pName.toLowerCase()} inside ${cleanName}, establishing durable mental models before moving downstream.`,
    topics: arch.pillarSubtopics[idx].map((topic) => ({
      name: topic,
      detail: `Master ${topic.toLowerCase()} within ${cleanName}, understanding both core mechanics and practical failure modes.`,
      phaseId: `phase-${idx + 1}`,
    })),
  }));

  const phases = arch.pillarNames.map((pName, idx) => {
    const c = courses[idx % courses.length];
    const v = arch.visualTools[idx % arch.visualTools.length];
    return {
      id: `phase-${idx + 1}`,
      stageTag: `PHASE 0${idx + 1} — ${pName.toUpperCase()}`,
      title: `${pName} in ${cleanName}`,
      duration: idx < 2 ? "2 Weeks" : "2–3 Weeks",
      color: colors[idx],
      prerequisiteFrom:
        idx === 0
          ? `Entry point calibrated for ${req.experienceLevel} learners — no prior ${cleanName} mastery assumed.`
          : `Phase 0${idx} (${arch.pillarNames[idx - 1]}) provides the exact mental models and vocabulary needed here.`,
      whyNotSkip:
        idx === 0
          ? `Skipping ${pName.toLowerCase()} causes fragmented memorization and forces constant backtracking once real problems appear.`
          : `Without ${pName.toLowerCase()}, downstream work in ${arch.pillarNames[Math.min(idx + 1, 5)].toLowerCase()} becomes fragile trial-and-error.`,
      syllabusLabel: `Phase 0${idx + 1} Core Modules — ${pName}`,
      pairedResources: {
        course: { title: c.title, platform: c.platformBadge, url: c.url },
        book: {
          title: arch.bookTitle(cleanName),
          author: arch.bookAuthor,
          monogram,
          color: colors[idx],
          url: courses[0].url,
        },
        visual: { title: v.title, platform: v.provider, url: v.url },
      },
      modules: arch.pillarSubtopics[idx].map((topic, mIdx) => ({
        code: `Unit ${idx + 1}.${mIdx + 1}`,
        title: topic,
        concepts: `Core theory, practical workflow, edge cases, and hands-on verification exercises for ${topic.toLowerCase()} in ${cleanName}.`,
      })),
    };
  });

  const heatmapTopics = arch.pillarNames.map((pName, idx) => {
    const patterns: CoverageLevel[][] = [
      ["deep", "deep", "core", "deep"],
      ["deep", "core", "core", "brief"],
      ["core", "deep", "deep", "core"],
      ["core", "deep", "deep", "brief"],
      ["deep", "core", "core", "none"],
      ["brief", "deep", "deep", "brief"],
    ];
    const row = patterns[idx] ?? ["core", "core", "core", "brief"];
    return {
      topic: `${pName}: ${arch.pillarSubtopics[idx][0]}`,
      coverage: {
        "course-1": row[0],
        "course-2": row[1],
        "course-3": row[2],
        "course-4": row[3],
      },
    };
  });

  const buildTriad = (courseIdx: number, note: string): PurposeTriad => {
    const c = courses[courseIdx] ?? courses[0];
    const v = arch.visualTools[courseIdx % arch.visualTools.length];
    return {
      note,
      course: {
        role: "PRIMARY COURSE",
        title: c.title,
        provider: c.platformBadge,
        monogram,
        kicker: c.platform.toUpperCase(),
        color: colors[courseIdx % colors.length],
        why: c.verdict.coverage,
        url: c.url,
      },
      book: {
        role: "PRIMARY BOOK",
        title: arch.bookTitle(cleanName),
        provider: arch.bookAuthor,
        monogram: "BOOK",
        kicker: "CANONICAL",
        color: "violet",
        why: `Provides the durable conceptual spine behind every ${cleanName} phase.`,
        url: courses[0].url,
      },
      visual: {
        role: "VISUAL COMPANION",
        title: v.title,
        provider: v.provider,
        monogram: "LAB",
        kicker: "INTERACTIVE",
        color: "teal",
        why: `Turns abstract ${cleanName} mechanics into live, manipulable intuition.`,
        url: v.url,
      },
    };
  };

  const resources = [
    ...courses.map((c, idx) => ({
      category: "course" as const,
      title: c.title,
      provider: c.platformBadge,
      cost: c.cost,
      phase: `Phase 0${idx + 1}–0${Math.min(idx + 3, 6)}`,
      purposeFit: c.bestFor,
      color: colors[idx],
      monogram: c.shortTitle.slice(0, 4).toUpperCase(),
      desc: c.verdict.coverage,
      url: c.url,
    })),
    {
      category: "book" as const,
      title: arch.bookTitle(cleanName),
      provider: arch.bookAuthor,
      cost: "Free / Print",
      phase: "Phase 01–04",
      purposeFit: "First-Principles",
      color: "violet" as AccentTone,
      monogram,
      desc: `Canonical structured reading spine linking ${cleanName} theory to real-world execution trade-offs.`,
      url: courses[0].url,
      chaptersSummary: [
        `Part I: ${arch.pillarNames[0]} & ${arch.pillarNames[1]} — foundational models and core vocabulary.`,
        `Part II: ${arch.pillarNames[2]} & ${arch.pillarNames[3]} — hands-on workflows and pattern execution.`,
        `Part III: ${arch.pillarNames[4]} & ${arch.pillarNames[5]} — quality trade-offs, scaling, and capstone synthesis.`,
      ],
    },
    {
      category: "book" as const,
      title: `Applied ${cleanName} Patterns & Case Studies`,
      provider: "Industry Engineering Press",
      cost: "Paid",
      phase: "Phase 04–06",
      purposeFit: "Career Mastery",
      color: "emerald" as AccentTone,
      monogram: "CASE",
      desc: `Production war stories, failure post-mortems, and architecture trade-offs from senior ${cleanName} teams.`,
      url: courses[1].url,
      chaptersSummary: [
        "Ch 1–3: Designing clean, maintainable foundations and avoiding early anti-patterns.",
        "Ch 4–7: Debugging real bottlenecks, measurement discipline, and operational excellence.",
      ],
    },
    {
      category: "article" as const,
      title: `${cleanName} Official Specification & Architecture Guides`,
      provider: "Primary Documentation",
      cost: "Free",
      phase: "Phase 01–06",
      purposeFit: "Mental Map",
      color: "teal" as AccentTone,
      desc: `Ground-truth reference docs, RFCs, and idiomatic style guides for ${cleanName}.`,
      url: courses[0].url,
    },
    {
      category: "article" as const,
      title: `How Senior Practitioners Debug & Review ${cleanName}`,
      provider: "Engineering Essays",
      cost: "Free",
      phase: "Phase 04–05",
      purposeFit: "Hands-On Builder",
      color: "cobalt" as AccentTone,
      desc: "High-signal checklists separating junior trial-and-error from calm first-principles diagnostics.",
      url: courses[2].url,
    },
    ...arch.visualTools.map((vt, idx) => ({
      category: "visual" as const,
      title: vt.title,
      provider: vt.provider,
      cost: "Free",
      phase: `Phase 0${idx + 1}`,
      purposeFit: "Mental Map",
      visualMotif: vt.motif,
      desc: `Interactive sandbox and visual explorer for inspecting ${cleanName} mechanics live.`,
      url: vt.url,
    })),
    {
      category: "project" as const,
      title: `${cleanName} End-to-End Portfolio Capstone`,
      provider: "Self-Directed Build",
      cost: "Free",
      phase: "Phase 05–06",
      purposeFit: "Career Mastery",
      color: "amber" as AccentTone,
      desc: `Synthesize Phases 1–6 into one documented, tested ${cleanName} artifact with metrics and trade-off notes.`,
      url: courses[2].url,
    },
  ];

  return {
    slug: slugify(cleanName),
    isCustom: true,
    generationMode: "SYNTHESIS_ENGINE",
    experienceLevel: req.experienceLevel,
    selectedPurpose: req.purpose,
    dailyHours: req.dailyHours ?? 3,
    domain: arch.domain,
    title: cleanName,
    subtitle: `Structured visual learning atlas for ${cleanName} (${req.experienceLevel}) — ${paceNote.charAt(0).toLowerCase()}${paceNote.slice(1)}`,
    timeline: arch.timeline,
    sequencePhilosophy: {
      formula: arch.pillarNames.join(" → "),
      rationale: `${paceNote} Locking in conceptual mental models before intermediate tooling prevents blind memorization.`,
    },
    purposeTriads: {
      "mental-map": buildTriad(
        0,
        `Tailored for full-landscape intuition across ${cleanName}.`
      ),
      career: buildTriad(
        1,
        `Structured for portfolio credibility and career readiness in ${cleanName}.`
      ),
      builder: buildTriad(
        2,
        `Biased toward hands-on execution and shipping real artifacts in ${cleanName}.`
      ),
      academic: buildTriad(
        0,
        `Anchored in canonical specifications and first-principles rigor.`
      ),
      rapid: buildTriad(
        3,
        `High-signal 30-day literacy across terminology, tools, and trade-offs.`
      ),
    },
    knowledgeMap: {
      title: `${cleanName} — Complete Foundational Knowledge Map`,
      caveat: `Synthesized conceptual map for ${cleanName} (${req.experienceLevel}); inspect any pillar or sub-topic to jump to its exact phase.`,
      pillars,
    },
    progressionFlow: {
      title: `How the Layers Connect — ${cleanName} Mastery Sequence`,
      caveat:
        "Intentional sequence from core domain mental models to production synthesis.",
      layers: phases.map((p, idx) => ({
        num: `0${idx + 1}`,
        name: arch.pillarNames[idx],
        concepts: arch.pillarSubtopics[idx].join(", "),
        pairing: `${p.pairedResources.course.title} + ${p.pairedResources.visual.title}`,
        color: colors[idx],
        phaseId: p.id,
      })),
    },
    phases,
    courses,
    heatmapTopics,
    resources,
    decisionMatrix: [
      {
        requirement: `I want the clearest 0→1 mental map of ${cleanName}`,
        recommendation: `${courses[0].title} + ${arch.visualTools[0].title}`,
        url: courses[0].url,
      },
      {
        requirement: `I want a structured career transition track with portfolio projects`,
        recommendation: courses[1].title,
        url: courses[1].url,
      },
      {
        requirement: `I learn fastest by building hands-on artifacts immediately`,
        recommendation: courses[2].title,
        url: courses[2].url,
      },
      {
        requirement: `I want 30-day rapid literacy and visual intuition`,
        recommendation: `${courses[3].title} + ${arch.visualTools[1].title}`,
        url: courses[3].url,
      },
    ],
    schedule30Days: [
      {
        period: "Days 1–5",
        primary: `Phase 01: ${arch.pillarNames[0]} core lectures & docs`,
        parallel: `Sketch ${cleanName} mental map in ${arch.visualTools[0].title}`,
      },
      {
        period: "Days 6–10",
        primary: `Phase 02: ${arch.pillarNames[1]} mechanics & foundations`,
        parallel: "Canonical book notes + 1 mini diagnostic drill",
      },
      {
        period: "Days 11–15",
        primary: `Phase 03: ${arch.pillarNames[2]} setup & workflow drills`,
        parallel: `Interactive lab experiments in ${arch.visualTools[1].title}`,
      },
      {
        period: "Days 16–20",
        primary: `Phase 04: ${arch.pillarNames[3]} guided build #1`,
        parallel: "Log errors encountered & root causes in synthesis sheet",
      },
      {
        period: "Days 21–25",
        primary: `Phase 05: ${arch.pillarNames[4]} trade-offs & quality checks`,
        parallel: "Refactor mini-project applying architectural guardrails",
      },
      {
        period: "Days 26–30",
        primary: `Phase 06: ${arch.pillarNames[5]} capstone kickoff & review`,
        parallel: "Publish 1-page visual summary & plan Month 2 specialization",
      },
    ],
    dailyRoutine: DEFAULT_DAILY_ROUTINE,
    guardrails: [
      {
        tag: "PROTOCOL 01",
        title: "The Triad Rule",
        body: `Pair 1 structured course + 1 canonical book/reference + 1 interactive sandbox in every phase of ${cleanName}.`,
      },
      {
        tag: "PROTOCOL 02",
        title: "Advancement Checkpoint",
        body: "Before advancing a phase, draw the concept map from memory, ship one unassisted mini-artifact, and check off every syllabus module.",
      },
      {
        tag: "PROTOCOL 03",
        title: "Avoiding Tutorial Hell",
        body: `Once Phases 1–3 are solid, spend at least 50% of study time building your own ${cleanName} capstone instead of passive watching.`,
      },
    ],
  };
}
