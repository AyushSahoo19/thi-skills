import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  BLUEPRINT_INCLUDE,
  serializeBlueprint,
} from "@/lib/skill-serializer";

const PatchSkillSchema = z.object({
  selectedPurpose: z
    .enum(["mental-map", "career", "builder", "academic", "rapid"])
    .optional(),
  dailyHours: z.number().min(0.5).max(12).optional(),
  resetProgress: z.boolean().optional(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const record = await prisma.skillBlueprint.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      include: BLUEPRINT_INCLUDE,
    });

    if (!record) {
      return NextResponse.json(
        { error: "Skill blueprint not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ blueprint: serializeBlueprint(record) });
  } catch (err) {
    console.error("[GET /api/skills/[id]]", err);
    return NextResponse.json(
      { error: "Failed to load skill blueprint" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = PatchSkillSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid update payload" },
        { status: 400 }
      );
    }

    const existing = await prisma.skillBlueprint.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Skill blueprint not found" },
        { status: 404 }
      );
    }

    if (parsed.data.resetProgress) {
      await prisma.syllabusModule.updateMany({
        where: { phase: { blueprintId: existing.id } },
        data: { completed: false },
      });
    }

    const dataToUpdate: Record<string, unknown> = {};
    if (parsed.data.selectedPurpose !== undefined) {
      dataToUpdate.selectedPurpose = parsed.data.selectedPurpose;
    }
    if (parsed.data.dailyHours !== undefined) {
      dataToUpdate.dailyHours = parsed.data.dailyHours;
    }

    const updated = await prisma.skillBlueprint.update({
      where: { id: existing.id },
      data: dataToUpdate,
      include: BLUEPRINT_INCLUDE,
    });

    return NextResponse.json({ blueprint: serializeBlueprint(updated) });
  } catch (err) {
    console.error("[PATCH /api/skills/[id]]", err);
    return NextResponse.json(
      { error: "Failed to update skill blueprint" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const existing = await prisma.skillBlueprint.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      select: { id: true, isCustom: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Skill blueprint not found" },
        { status: 404 }
      );
    }

    if (!existing.isCustom) {
      return NextResponse.json(
        { error: "Curated flagship skills cannot be deleted" },
        { status: 400 }
      );
    }

    await prisma.skillBlueprint.delete({ where: { id: existing.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[DELETE /api/skills/[id]]", err);
    return NextResponse.json(
      { error: "Failed to delete skill blueprint" },
      { status: 500 }
    );
  }
}
