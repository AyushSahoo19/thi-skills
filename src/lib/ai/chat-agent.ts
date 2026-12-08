import { generateObject } from "ai";
import { google } from "@ai-sdk/google";
import { openai } from "@ai-sdk/openai";
import { z } from "zod";
import {
  computeBlueprintProgress,
  getPurposeMeta,
  rankCoursesForPurpose,
} from "@/lib/recommendation-engine";
import { GEMINI_MODEL_ID } from "@/lib/ai/skill-generator";
import type {
  LearningPurposeId,
  ResourceCategory,
  SkillBlueprintDTO,
} from "@/lib/types";

const AgentChatResponseSchema = z.object({
  reply: z.string().min(10),
  switchPurposeTo: z
    .enum(["mental-map", "career", "builder", "academic", "rapid"])
    .nullable()
    .optional(),
  completePhaseNumber: z.number().int().min(1).max(10).nullable().optional(),
  addResource: z
    .object({
      category: z.enum(["course", "book", "article", "visual", "project"]),
      title: z.string().min(3),
      provider: z.string().min(2),
      cost: z.string().default("Free"),
      phase: z.string().default("Phase 01"),
      purposeFit: z.string().default("Mental Map"),
      desc: z.string().min(10),
      url: z.string().default("https://roadmap.sh"),
    })
    .nullable()
    .optional(),
  generateNewSkill: z
    .object({
      skillName: z.string().min(2),
      experienceLevel: z
        .enum([
          "Complete Beginner",
          "Some Basics",
          "Switching from Adjacent Role",
        ])
        .default("Complete Beginner"),
      purpose: z
        .enum(["mental-map", "career", "builder", "academic", "rapid"])
        .default("mental-map"),
    })
    .nullable()
    .optional(),
});

export type AgentChatPlan = z.infer<typeof AgentChatResponseSchema>;

export async function runSkillAdvisorAgent(params: {
  blueprint: SkillBlueprintDTO;
  userMessage: string;
  history: Array<{ role: "USER" | "ASSISTANT"; content: string }>;
}): Promise<AgentChatPlan> {
  const { blueprint, userMessage, history } = params;
  const ranked = rankCoursesForPurpose(
    blueprint.courses,
    blueprint.selectedPurpose,
    blueprint.heatmapTopics
  );
  const progress = computeBlueprintProgress(blueprint);
  const purposeMeta = getPurposeMeta(blueprint.selectedPurpose);

  const hasGoogle = Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim());
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY?.trim());

  if (hasGoogle || hasOpenAI) {
    try {
      const model = hasGoogle
        ? google(GEMINI_MODEL_ID)
        : openai("gpt-4o-mini");

      const phaseDigest = blueprint.phases
        .map((p, idx) => {
          const pProg = progress.phaseProgress[p.id];
          return `Phase ${idx + 1}: ${p.title} (${p.duration}) — ${pProg?.done ?? 0}/${pProg?.total ?? 0} modules done | Unlock: ${p.prerequisiteFrom} | Why not skip: ${p.whyNotSkip} | Modules: ${p.modules.map((m) => `${m.code} ${m.title}`).join(", ")}`;
        })
        .join("\n");

      const courseDigest = ranked
        .map(
          (r, idx) =>
            `#${idx + 1} ${r.course.title} [${r.course.platform}] — Composite ${r.compositeScore}/100 (Coverage ${r.course.metrics.coverage}, Depth ${r.course.metrics.depth}, Hands-On ${r.course.metrics.handsOn}, Visual ${r.course.metrics.visual}) | Cost: ${r.course.cost} | Style: ${r.course.style} | Deep Topics: ${r.deepTopicCount} | Missing: ${r.gapTopics.slice(0, 3).join(", ") || "None"}`
        )
        .join("\n");

      const recentHistory = history
        .slice(-6)
        .map((m) => `${m.role}: ${m.content}`)
        .join("\n");

      const { object } = await generateObject({
        model,
        schema: AgentChatResponseSchema,
        prompt: `You are THI Skills AI Copilot — an authoritative, calm, practical learning strategist and curriculum advisor.

ACTIVE SKILL BLUEPRINT: ${blueprint.title} (${blueprint.domain})
SELECTED LEARNING PURPOSE: ${purposeMeta.title} (${blueprint.selectedPurpose})
DAILY STUDY BUDGET: ${blueprint.dailyHours} hrs/day
OVERALL PROGRESS: ${progress.completedModules}/${progress.totalModules} modules (${progress.overallPct}%)
SEQUENCE FORMULA: ${blueprint.sequencePhilosophy.formula}
SEQUENCE RATIONALE: ${blueprint.sequencePhilosophy.rationale}

PHASED SYLLABUS:
${phaseDigest}

RANKED CROSS-PLATFORM COURSES (for ${purposeMeta.shortLabel}):
${courseDigest}

RECENT CONVERSATION:
${recentHistory || "None"}

USER MESSAGE:
"${userMessage}"

INSTRUCTIONS:
- Give a crisp, structured, grounded answer referencing exact course titles, platforms, syllabus coverage gaps, and phase numbers from the context above.
- Use **bold** sparingly for key course/phase names. No emojis.
- Only populate switchPurposeTo, completePhaseNumber, addResource, or generateNewSkill if the user explicitly asks to switch purpose, mark a phase done, save/add a resource, or create/map a new skill roadmap.`,
      });

      return object;
    } catch (err) {
      console.warn(
        "[THI SkillAtlas Chat] Live LLM call failed, using Grounded Local Agent:",
        err
      );
    }
  }

  return runGroundedLocalAdvisor(blueprint, userMessage);
}

function runGroundedLocalAdvisor(
  blueprint: SkillBlueprintDTO,
  userMessage: string
): AgentChatPlan {
  const lower = userMessage.toLowerCase();
  const ranked = rankCoursesForPurpose(
    blueprint.courses,
    blueprint.selectedPurpose,
    blueprint.heatmapTopics
  );
  const winner = ranked[0];
  const runnerUp = ranked[1];
  const progress = computeBlueprintProgress(blueprint);
  const purposeMeta = getPurposeMeta(blueprint.selectedPurpose);

  // 1. Detect request to generate a brand-new skill roadmap
  const createSkillMatch = userMessage.match(
    /(?:generate|create|build|map)\s+(?:a\s+)?(?:new\s+)?(?:skill|roadmap|atlas|learning\s+path|course\s+plan)\s+(?:for|on|about)\s+([A-Za-z0-9\s&+#./-]{2,60})/i
  );
  if (createSkillMatch) {
    const requestedSkill = createSkillMatch[1]
      .replace(/[.?!]+$/, "")
      .trim();
    return {
      reply: `Creating a complete full-phased Learning Atlas for **${requestedSkill}** right now — including its 6-pillar Foundational Knowledge Map, sequenced syllabus phases, cross-platform course comparison (Coursera, Udemy, YouTube, University/OCW), segregated books & visualizers, and 30-day execution schedule.\n\nSwitching your workspace to **${requestedSkill}** as soon as it is saved to your database.`,
      generateNewSkill: {
        skillName: requestedSkill,
        experienceLevel: lower.includes("switch")
          ? "Switching from Adjacent Role"
          : lower.includes("basic") || lower.includes("intermediate")
            ? "Some Basics"
            : "Complete Beginner",
        purpose: detectPurposeInText(lower) ?? blueprint.selectedPurpose,
      },
    };
  }

  // 2. Detect request to switch learning purpose
  const detectedPurpose = detectPurposeInText(lower);
  if (
    detectedPurpose &&
    (lower.includes("switch") ||
      lower.includes("change") ||
      lower.includes("set purpose") ||
      lower.includes("re-rank") ||
      lower.includes("rerank") ||
      lower.includes("tailor") ||
      lower.includes("goal is"))
  ) {
    const newRanked = rankCoursesForPurpose(
      blueprint.courses,
      detectedPurpose,
      blueprint.heatmapTopics
    );
    const newPurpose = getPurposeMeta(detectedPurpose);
    const newTop = newRanked[0];
    const newSecond = newRanked[1];

    return {
      reply: `Updated your **${blueprint.title}** Learning Purpose to **${newPurpose.title}** and re-ranked every course in your database.\n\n- **New #1 Recommended Course:** **${newTop.course.title}** (${newTop.course.platformBadge}) — **${newTop.compositeScore}/100** composite fit (Coverage ${newTop.course.metrics.coverage}, Depth ${newTop.course.metrics.depth}, Hands-On ${newTop.course.metrics.handsOn}, Visual ${newTop.course.metrics.visual}).\n- **Why it wins:** ${newTop.course.verdict.coverage}\n- **Runner-Up Alternative:** **${newSecond?.course.shortTitle ?? "Alternate Track"}** (${newSecond?.compositeScore ?? 85}/100) — ${newTop.course.runnerUpNote}\n- **Study Routine Adjustment:** ${newPurpose.routineTip}`,
      switchPurposeTo: detectedPurpose,
    };
  }

  // 3. Detect request to mark a phase complete
  const completeMatch = lower.match(
    /(?:mark|complete|finish|check\s*off)\s+phase\s*0?(\d+)/i
  );
  if (completeMatch) {
    const phaseNum = Number(completeMatch[1]);
    const targetPhase = blueprint.phases[phaseNum - 1];
    if (targetPhase) {
      const nextPhase = blueprint.phases[phaseNum];
      return {
        reply: `Marked all **${targetPhase.modules.length} syllabus modules** in **Phase 0${phaseNum}: ${targetPhase.title}** as completed in your phased database.\n\n${
          nextPhase
            ? `**What unlocks next — Phase 0${phaseNum + 1}: ${nextPhase.title}** (${nextPhase.duration})\n- **Why this sequence works:** ${nextPhase.prerequisiteFrom}\n- **Recommended Triad:** Course: **${nextPhase.pairedResources.course.title}** · Book: **${nextPhase.pairedResources.book.title}** · Visualizer: **${nextPhase.pairedResources.visual.title}**.`
            : `You have completed the final phase of **${blueprint.title}**. Next step: ship your capstone project and document architectural trade-offs publicly.`
        }`,
        completePhaseNumber: phaseNum,
      };
    }
  }

  // 4. Detect request to add a custom resource
  const addResourceMatch = userMessage.match(
    /(?:add|save)\s+(?:a\s+)?(book|course|article|visual|project)\s+(?:called|titled|named)?\s*["']?([^"'\n]+?)["']?(?:\s+by\s+([^\n.]+))?$/i
  );
  if (addResourceMatch) {
    const cat = addResourceMatch[1].toLowerCase() as ResourceCategory;
    const title = addResourceMatch[2].trim();
    const provider = addResourceMatch[3]?.trim() || "User Curated";
    return {
      reply: `Saved **${title}** (${provider}) into your **${blueprint.title}** segregated **${cat.toUpperCase()}** library in the database. It is now visible under the Resources Ecosystem tab.`,
      addResource: {
        category: cat,
        title,
        provider,
        cost: "Free",
        phase: "Phase 01",
        purposeFit: purposeMeta.shortLabel,
        desc: `User-curated ${cat} added via THI Skills Copilot for ${blueprint.title}.`,
        url: "https://roadmap.sh",
      },
    };
  }

  // 5. Course comparison / free vs paid / Coursera vs Udemy vs YouTube
  if (
    /compar|udemy|coursera|youtube|best course|free|cost|budget|which course|recommend|gap|miss/.test(
      lower
    )
  ) {
    const freeCourses = ranked.filter((r) =>
      r.course.cost.toLowerCase().includes("free")
    );
    const comparisonLines = ranked
      .slice(0, 4)
      .map(
        (r, i) =>
          `${i + 1}. **${r.course.shortTitle}** (${r.course.platformBadge} · ${r.course.cost}) — **${r.compositeScore}/100** | Coverage ${r.course.metrics.coverage}, Depth ${r.course.metrics.depth}, Hands-On ${r.course.metrics.handsOn}, Visual ${r.course.metrics.visual}. Best for: *${r.course.bestFor}*.`
      )
      .join("\n");

    const gapNote =
      winner.gapTopics.length > 0
        ? `\n\n**Syllabus Heatmap Gaps to Patch:** **${winner.course.shortTitle}** does not deeply cover *${winner.gapTopics.slice(0, 3).join(", ")}*. Pair it with **${runnerUp?.course.shortTitle ?? "the phase canonical book"}** so your full syllabus has zero blind spots.`
        : `\n\n**Full Coverage Signal:** **${winner.course.shortTitle}** achieves **${winner.deepTopicCount} Deep** and **${winner.coreTopicCount} Core** topic hits across your syllabus heatmap.`;

    const freeNote =
      lower.includes("free") || lower.includes("budget")
        ? `\n\n**Best Zero-Cost Track:** Start with **${freeCourses[0]?.course.title ?? winner.course.title}** (${freeCourses[0]?.course.platformBadge ?? winner.course.platformBadge}) — cost is **${freeCourses[0]?.course.cost ?? "Free"}**.`
        : "";

    return {
      reply: `Here is your cross-platform course ranking for **${blueprint.title}** tailored to **${purposeMeta.title}**:\n\n${comparisonLines}\n\n**#1 Verdict — ${winner.course.title}:**\n- **Content Coverage:** ${winner.course.verdict.coverage}\n- **Depth:** ${winner.course.verdict.depth}\n- **Teaching Style:** ${winner.course.verdict.style}${gapNote}${freeNote}`,
    };
  }

  // 6. Sequence / skip / why follow order / specific phase inquiry
  const phaseAskMatch = lower.match(/phase\s*0?(\d+)/);
  if (
    phaseAskMatch ||
    /sequence|order|skip|why|prerequisite|roadmap|syllabus/.test(lower)
  ) {
    if (phaseAskMatch) {
      const idx = Number(phaseAskMatch[1]) - 1;
      const ph = blueprint.phases[idx];
      if (ph) {
        const modList = ph.modules
          .map((m) => `- **${m.code}: ${m.title}** — ${m.concepts}`)
          .join("\n");
        return {
          reply: `**Phase 0${idx + 1}: ${ph.title}** (${ph.duration})\n\n- **Unlocked By:** ${ph.prerequisiteFrom}\n- **Why You Must Not Skip:** ${ph.whyNotSkip}\n- **Phase Triad:** Course: **${ph.pairedResources.course.title}** · Book: **${ph.pairedResources.book.title}** · Visualizer: **${ph.pairedResources.visual.title}**\n\n**Detailed Topic Syllabus:**\n${modList}`,
        };
      }
    }

    return {
      reply: `**Sequence Architecture for ${blueprint.title}:**\n\n\`${blueprint.sequencePhilosophy.formula}\`\n\n**Why Follow This Exact Order:** ${blueprint.sequencePhilosophy.rationale}\n\n**Your Current Position:** **${progress.completedModules}/${progress.totalModules} syllabus modules** complete (**${progress.overallPct}%**). Focus on **Phase 0${Math.min(progress.completedPhases + 1, blueprint.phases.length)}: ${blueprint.phases[Math.min(progress.completedPhases, blueprint.phases.length - 1)]?.title}** next, pairing its structured course with its canonical book and interactive visualizer before advancing.`,
    };
  }

  // 7. Study plan / daily routine / 30-day schedule
  if (/day|week|schedule|routine|plan|hour|time|book|resource/.test(lower)) {
    const hrs = blueprint.dailyHours;
    const routineLines = blueprint.dailyRoutine
      .map(
        (s) =>
          `- **${s.label}:** ${Math.round((s.pct / 100) * hrs * 60)} min/day (${Math.round(s.pct)}%) — ${s.note}`
      )
      .join("\n");
    const books = blueprint.resources
      .filter((r) => r.category === "book")
      .slice(0, 2)
      .map((b) => `**${b.title}** (${b.provider})`)
      .join(" & ");

    return {
      reply: `Here is your calibrated **${hrs}h/day execution protocol** for **${blueprint.title}** (${purposeMeta.shortLabel}):\n\n${routineLines}\n\n**Month-One Starting Sprint (${blueprint.schedule30Days[0]?.period ?? "Days 1–5"}):**\n- **Primary Track:** ${blueprint.schedule30Days[0]?.primary}\n- **Parallel Visual Lab:** ${blueprint.schedule30Days[0]?.parallel}\n\n**Core Reading Spine:** ${books || "Canonical phase textbooks in the Resources tab"}.`,
    };
  }

  // Default executive guidance response grounded in live DB state
  const nextPhaseIdx = Math.min(
    progress.completedPhases,
    blueprint.phases.length - 1
  );
  const nextPhase = blueprint.phases[nextPhaseIdx];

  return {
    reply: `For **${blueprint.title}** under your **${purposeMeta.title}** goal (**${progress.overallPct}%** mastery so far):\n\n1. **Best Overall Course Right Now:** **${winner.course.title}** (${winner.course.platformBadge}, **${winner.compositeScore}/100** match) — ${winner.course.verdict.style}\n2. **Next Sequenced Phase:** **Phase 0${nextPhaseIdx + 1}: ${nextPhase?.title}** (${nextPhase?.duration}) — covers ${nextPhase?.modules.map((m) => m.title).join(", ")}.\n3. **Why Stay in Sequence:** ${nextPhase?.whyNotSkip}\n\nYou can also ask me to *"compare Coursera vs Udemy vs YouTube"*, *"switch purpose to Hands-On Builder"*, *"mark Phase 1 complete"*, or *"generate a roadmap for Rust Systems Engineering"*.`,
  };
}

function detectPurposeInText(lower: string): LearningPurposeId | null {
  if (/mental\s*map|visual|intuition|big\s*picture/.test(lower))
    return "mental-map";
  if (/career|job|interview|hire|portfolio/.test(lower)) return "career";
  if (/builder|hands[- ]?on|code[- ]?first|project|ship|build/.test(lower))
    return "builder";
  if (/academic|first[- ]?principle|math|theory|rigor|textbook/.test(lower))
    return "academic";
  if (/rapid|30[- ]?day|fast|quick|literacy|crash/.test(lower)) return "rapid";
  return null;
}
