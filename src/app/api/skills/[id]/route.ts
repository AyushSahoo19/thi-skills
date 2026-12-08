import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient, getVerifiedUser } from "@/lib/supabase/server";
import {
  getFullBlueprint,
  updateUserBlueprintPreferences,
} from "@/lib/blueprint-repo";
import {
  applyRateLimitHeaders,
  enforceRateLimit,
  rateLimitExceededResponse,
} from "@/lib/rate-limit";

const PatchSkillSchema = z.object({
  selectedPurpose: z
    .enum(["mental-map", "career", "builder", "academic", "rapid"])
    .optional(),
  dailyHours: z.number().min(0.5).max(12).optional(),
  resetProgress: z.boolean().optional(),
});

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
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

    const { id } = await context.params;
    const blueprint = await getFullBlueprint(supabase, {
      idOrSlug: id,
      userId: user?.id,
    });

    if (!blueprint) {
      return applyRateLimitHeaders(
        NextResponse.json(
          { error: "Skill blueprint not found" },
          { status: 404 }
        ),
        rl
      );
    }

    return applyRateLimitHeaders(NextResponse.json({ blueprint }), rl);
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
    const supabase = await createClient();
    const user = await getVerifiedUser(supabase);

    if (!user) {
      return NextResponse.json(
        {
          error: "Sign in to save your workspace preferences and progress.",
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
    const parsed = PatchSkillSchema.safeParse(body);
    if (!parsed.success) {
      return applyRateLimitHeaders(
        NextResponse.json(
          { error: "Invalid update payload" },
          { status: 400 }
        ),
        rl
      );
    }

    const existing = await getFullBlueprint(supabase, {
      idOrSlug: id,
      userId: user.id,
    });

    if (!existing) {
      return applyRateLimitHeaders(
        NextResponse.json(
          { error: "Skill blueprint not found" },
          { status: 404 }
        ),
        rl
      );
    }

    if (parsed.data.resetProgress) {
      await supabase
        .from("user_module_progress")
        .delete()
        .eq("user_id", user.id)
        .eq("blueprint_id", existing.id);
    }

    if (
      parsed.data.selectedPurpose !== undefined ||
      parsed.data.dailyHours !== undefined
    ) {
      await updateUserBlueprintPreferences(supabase, user.id, existing.id, {
        selectedPurpose: parsed.data.selectedPurpose,
        dailyHours: parsed.data.dailyHours,
      });
    }

    const updated = await getFullBlueprint(supabase, {
      idOrSlug: existing.id,
      userId: user.id,
    });

    return applyRateLimitHeaders(
      NextResponse.json({ blueprint: updated }),
      rl
    );
  } catch (err) {
    console.error("[PATCH /api/skills/[id]]", err);
    return NextResponse.json(
      { error: "Failed to update skill blueprint" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const user = await getVerifiedUser(supabase);

    if (!user) {
      return NextResponse.json(
        {
          error: "Sign in to manage custom skill blueprints.",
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
    const { data: existing } = await supabase
      .from("skill_blueprints")
      .select("id, is_custom, user_id")
      .or(`id.eq.${id},slug.eq.${id}`)
      .maybeSingle();

    if (!existing) {
      return applyRateLimitHeaders(
        NextResponse.json(
          { error: "Skill blueprint not found" },
          { status: 404 }
        ),
        rl
      );
    }

    if (!existing.is_custom || existing.user_id !== user.id) {
      return applyRateLimitHeaders(
        NextResponse.json(
          { error: "Only your own custom blueprints can be deleted" },
          { status: 403 }
        ),
        rl
      );
    }

    const { error } = await supabase
      .from("skill_blueprints")
      .delete()
      .eq("id", existing.id)
      .eq("user_id", user.id);

    if (error) {
      throw new Error(error.message);
    }

    return applyRateLimitHeaders(NextResponse.json({ ok: true }), rl);
  } catch (err) {
    console.error("[DELETE /api/skills/[id]]", err);
    return NextResponse.json(
      { error: "Failed to delete skill blueprint" },
      { status: 500 }
    );
  }
}
