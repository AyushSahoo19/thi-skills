import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  listSkillSummaries,
  persistBlueprintToDb,
} from "@/lib/skill-serializer";
import {
  generateSkillBlueprint,
  getActiveAiRuntimeInfo,
} from "@/lib/ai/skill-generator";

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

export async function GET() {
  try {
    const [skills, counts] = await Promise.all([
      listSkillSummaries(),
      Promise.all([
        prisma.skillBlueprint.count(),
        prisma.skillPhase.count(),
        prisma.syllabusModule.count(),
        prisma.courseOption.count(),
        prisma.learningResource.count(),
        prisma.chatMessage.count(),
      ]),
    ]);

    return NextResponse.json({
      skills,
      runtime: getActiveAiRuntimeInfo(),
      dbStats: {
        blueprints: counts[0],
        phases: counts[1],
        modules: counts[2],
        courses: counts[3],
        resources: counts[4],
        chatMessages: counts[5],
      },
    });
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
    const body = await req.json();
    const parsed = CreateSkillSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid skill request", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const rawBlueprint = await generateSkillBlueprint(parsed.data);
    const saved = await persistBlueprintToDb(rawBlueprint, {
      ensureUniqueSlug: true,
    });
    const skills = await listSkillSummaries();

    return NextResponse.json(
      {
        blueprint: saved,
        skills,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/skills]", err);
    return NextResponse.json(
      { error: "Failed to generate skill blueprint" },
      { status: 500 }
    );
  }
}
