import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient, getVerifiedUser } from "@/lib/supabase/server";
import {
  createCustomBlueprintInSupabase,
  getDatabaseStats,
  listVisibleBlueprintSummaries,
} from "@/lib/blueprint-repo";
import {
  generateSkillBlueprint,
  getActiveAiRuntimeInfo,
} from "@/lib/ai/skill-generator";
import {
  applyRateLimitHeaders,
  enforceRateLimit,
  rateLimitExceededResponse,
} from "@/lib/rate-limit";

export const maxDuration = 60;

const CreateSkillSchema = z.object({
  skillName: z.string().trim().min(2).max(90),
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
  dailyHours: z.number().min(0.5).max(12).optional().default(3),
  customGoal: z.string().max(400).optional(),
});

export async function GET(req: Request) {
  try {
    const supabase = await createClient();
    const user = await getVerifiedUser(supabase);

    const rl = await enforceRateLimit({
      req,
      policy: "read-api",
      userId: user?.id,
      supabase,
    });
    if (!rl.allowed) return rateLimitExceededResponse(rl);

    const [skills, dbStats] = await Promise.all([
      listVisibleBlueprintSummaries(supabase, user?.id),
      getDatabaseStats(supabase, user?.id),
    ]);

    return applyRateLimitHeaders(
      NextResponse.json({
        skills,
        user,
        runtime: getActiveAiRuntimeInfo(),
        dbStats,
      }),
      rl
    );
  } catch (err) {
    console.error("[GET /api/skills]", err);
    return NextResponse.json(
      { error: "Failed to load skills" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const user = await getVerifiedUser(supabase);

    if (!user) {
      return NextResponse.json(
        {
          error:
            "Sign in to generate and save custom AI skill blueprints to your personal workspace.",
          code: "AUTH_REQUIRED",
        },
        { status: 401 }
      );
    }

    const rl = await enforceRateLimit({
      req,
      policy: "ai-generate",
      userId: user.id,
      supabase,
    });
    if (!rl.allowed) return rateLimitExceededResponse(rl);

    const body = await req.json();
    const parsed = CreateSkillSchema.safeParse(body);
    if (!parsed.success) {
      return applyRateLimitHeaders(
        NextResponse.json(
          { error: "Invalid skill request", issues: parsed.error.flatten() },
          { status: 400 }
        ),
        rl
      );
    }

    const rawBlueprint = await generateSkillBlueprint(parsed.data);
    const saved = await createCustomBlueprintInSupabase(
      supabase,
      user.id,
      rawBlueprint
    );
    const skills = await listVisibleBlueprintSummaries(supabase, user.id);

    return applyRateLimitHeaders(
      NextResponse.json(
        {
          blueprint: saved,
          skills,
        },
        { status: 201 }
      ),
      rl
    );
  } catch (err) {
    console.error("[POST /api/skills]", err);
    return NextResponse.json(
      { error: "Failed to generate skill blueprint" },
      { status: 500 }
    );
  }
}
