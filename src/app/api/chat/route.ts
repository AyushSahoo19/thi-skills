import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  BLUEPRINT_INCLUDE,
  listSkillSummaries,
  persistBlueprintToDb,
  serializeBlueprint,
} from "@/lib/skill-serializer";
import { runSkillAdvisorAgent } from "@/lib/ai/chat-agent";
import { generateSkillBlueprint } from "@/lib/ai/skill-generator";
import type { ChatActionPayload } from "@/lib/types";

export const maxDuration = 60;

const ChatPostSchema = z.object({
  blueprintId: z.string().min(1),
  message: z.string().trim().min(1).max(2000),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = ChatPostSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid chat message" },
        { status: 400 }
      );
    }

    const record = await prisma.skillBlueprint.findUnique({
      where: { id: parsed.data.blueprintId },
      include: BLUEPRINT_INCLUDE,
    });

    if (!record) {
      return NextResponse.json(
        { error: "Skill blueprint not found" },
        { status: 404 }
      );
    }

    const blueprint = serializeBlueprint(record);

    const userMsg = await prisma.chatMessage.create({
      data: {
        blueprintId: blueprint.id,
        role: "USER",
        content: parsed.data.message,
        actionsJson: JSON.stringify({}),
      },
    });

    const plan = await runSkillAdvisorAgent({
      blueprint,
      userMessage: parsed.data.message,
      history: blueprint.chatMessages.map((m) => ({
        role: m.role,
        content: m.content,
      })),
    });

    const actions: ChatActionPayload = {};

    // Execute structured agentic database mutations
    if (plan.switchPurposeTo) {
      await prisma.skillBlueprint.update({
        where: { id: blueprint.id },
        data: { selectedPurpose: plan.switchPurposeTo },
      });
      actions.switchedPurpose = plan.switchPurposeTo;
    }

    if (plan.completePhaseNumber) {
      const targetPhase = blueprint.phases[plan.completePhaseNumber - 1];
      if (targetPhase) {
        await prisma.syllabusModule.updateMany({
          where: { phaseId: targetPhase.id },
          data: { completed: true },
        });
        actions.completedModules = targetPhase.modules.map((m) => ({
          id: m.id,
          code: m.code,
          title: m.title,
        }));
      }
    }

    if (plan.addResource) {
      const nextOrder = blueprint.resources.length;
      await prisma.learningResource.create({
        data: {
          blueprintId: blueprint.id,
          orderIndex: nextOrder,
          category: plan.addResource.category,
          title: plan.addResource.title,
          provider: plan.addResource.provider,
          cost: plan.addResource.cost || "Free",
          phaseLabel: plan.addResource.phase || "Phase 01",
          purposeFit: plan.addResource.purposeFit || "Mental Map",
          color: "cobalt",
          description: plan.addResource.desc,
          url: plan.addResource.url || "https://roadmap.sh",
          chaptersJson: JSON.stringify([]),
        },
      });
      actions.addedResource = {
        title: plan.addResource.title,
        category: plan.addResource.category,
        provider: plan.addResource.provider,
      };
    }

    let createdBlueprintId: string | null = null;
    if (plan.generateNewSkill) {
      const rawNew = await generateSkillBlueprint({
        skillName: plan.generateNewSkill.skillName,
        experienceLevel: plan.generateNewSkill.experienceLevel,
        purpose: plan.generateNewSkill.purpose,
      });
      const savedNew = await persistBlueprintToDb(rawNew, {
        ensureUniqueSlug: true,
      });
      createdBlueprintId = savedNew.id;
      actions.generatedSkill = {
        id: savedNew.id,
        slug: savedNew.slug,
        title: savedNew.title,
      };
    }

    const assistantMsg = await prisma.chatMessage.create({
      data: {
        blueprintId: blueprint.id,
        role: "ASSISTANT",
        content: plan.reply,
        actionsJson: JSON.stringify(actions),
      },
    });

    const refreshedRecord = await prisma.skillBlueprint.findUnique({
      where: { id: createdBlueprintId ?? blueprint.id },
      include: BLUEPRINT_INCLUDE,
    });

    const skills = await listSkillSummaries();

    return NextResponse.json({
      userMessage: {
        id: userMsg.id,
        blueprintId: userMsg.blueprintId,
        role: "USER",
        content: userMsg.content,
        actions: null,
        createdAt: userMsg.createdAt.toISOString(),
      },
      assistantMessage: {
        id: assistantMsg.id,
        blueprintId: assistantMsg.blueprintId,
        role: "ASSISTANT",
        content: assistantMsg.content,
        actions,
        createdAt: assistantMsg.createdAt.toISOString(),
      },
      blueprint: refreshedRecord ? serializeBlueprint(refreshedRecord) : null,
      skills,
      switchedToBlueprintId: createdBlueprintId,
    });
  } catch (err) {
    console.error("[POST /api/chat]", err);
    return NextResponse.json(
      { error: "Failed to process AI Copilot message" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const blueprintId = searchParams.get("blueprintId");
    if (!blueprintId) {
      return NextResponse.json(
        { error: "blueprintId is required" },
        { status: 400 }
      );
    }

    await prisma.chatMessage.deleteMany({
      where: { blueprintId },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[DELETE /api/chat]", err);
    return NextResponse.json(
      { error: "Failed to clear chat" },
      { status: 500 }
    );
  }
}
