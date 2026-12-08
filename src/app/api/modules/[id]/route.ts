import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient, getVerifiedUser } from "@/lib/supabase/server";
import { upsertUserModuleProgress } from "@/lib/blueprint-repo";
import {
  applyRateLimitHeaders,
  enforceRateLimit,
  rateLimitExceededResponse,
} from "@/lib/rate-limit";

const PatchModuleSchema = z.object({
  completed: z.boolean().optional(),
  notes: z.string().max(1000).optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const user = await getVerifiedUser(supabase);

    if (!user) {
      return NextResponse.json(
        {
          error: "Sign in to save topic mastery progress to your workspace.",
          code: "AUTH_REQUIRED",
        },
        { status: 401 }
      );
    }

    const rl = await enforceRateLimit({
      req,
      policy: "mutations",
      userId: user.id,
      supabase,
    });
    if (!rl.allowed) return rateLimitExceededResponse(rl);

    const { id } = await context.params;
    const body = await req.json();
    const parsed = PatchModuleSchema.safeParse(body);
    if (!parsed.success) {
      return applyRateLimitHeaders(
        NextResponse.json(
          { error: "Invalid module update" },
          { status: 400 }
        ),
        rl
      );
    }

    const updated = await upsertUserModuleProgress(supabase, user.id, id, {
      completed: parsed.data.completed,
      notes: parsed.data.notes,
    });

    if (!updated) {
      return applyRateLimitHeaders(
        NextResponse.json(
          { error: "Syllabus module not found" },
          { status: 404 }
        ),
        rl
      );
    }

    return applyRateLimitHeaders(NextResponse.json({ module: updated }), rl);
  } catch (err) {
    console.error("[PATCH /api/modules/[id]]", err);
    return NextResponse.json(
      { error: "Failed to update syllabus module" },
      { status: 500 }
    );
  }
}
