import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const PatchModuleSchema = z.object({
  completed: z.boolean().optional(),
  notes: z.string().max(1000).optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = PatchModuleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid module update" },
        { status: 400 }
      );
    }

    const updated = await prisma.syllabusModule.update({
      where: { id },
      data: {
        ...(parsed.data.completed !== undefined
          ? { completed: parsed.data.completed }
          : {}),
        ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
      },
    });

    return NextResponse.json({ module: updated });
  } catch (err) {
    console.error("[PATCH /api/modules/[id]]", err);
    return NextResponse.json(
      { error: "Failed to update syllabus module" },
      { status: 500 }
    );
  }
}
