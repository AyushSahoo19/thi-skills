import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient, getVerifiedUser } from "@/lib/supabase/server";
import {
  createCustomBlueprintInSupabase,
  getFullBlueprint,
  listVisibleBlueprintSummaries,
  updateUserBlueprintPreferences,
} from "@/lib/blueprint-repo";
import { runSkillAdvisorAgent } from "@/lib/ai/chat-agent";
import { generateSkillBlueprint } from "@/lib/ai/skill-generator";
import {
  applyRateLimitHeaders,
  enforceRateLimit,
  rateLimitExceededResponse,
} from "@/lib/rate-limit";
import {
  getUserBillingSummary,
  recordSkillMapGenerationUsage,
} from "@/lib/billing";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ChatActionPayload } from "@/lib/types";

export const maxDuration = 60;

const ChatPostSchema = z.object({
  blueprintId: z.string().min(1),
  message: z.string().trim().min(1).max(2000),
});

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const user = await getVerifiedUser(supabase);

    const rl = await enforceRateLimit({
      req,
      policy: "ai-chat",
      userId: user?.id,
      supabase,
    });
    if (!rl.allowed) return rateLimitExceededResponse(rl);

    const body = await req.json();
    const parsed = ChatPostSchema.safeParse(body);
    if (!parsed.success) {
      return applyRateLimitHeaders(
        NextResponse.json({ error: "Invalid chat message" }, { status: 400 }),
        rl
      );
    }

    const blueprint = await getFullBlueprint(supabase, {
      idOrSlug: parsed.data.blueprintId,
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

    const plan = await runSkillAdvisorAgent({
      blueprint,
      userMessage: parsed.data.message,
      history: blueprint.chatMessages.map((m) => ({
        role: m.role,
        content: m.content,
      })),
    });

    // Guests can chat with Gemini in read-only preview mode without mutating DB state.
    if (!user) {
      const now = new Date().toISOString();
      return applyRateLimitHeaders(
        NextResponse.json({
          guestMode: true,
          userMessage: {
            id: `guest-u-${Date.now()}`,
            blueprintId: blueprint.id,
            role: "USER",
            content: parsed.data.message,
            actions: null,
            createdAt: now,
          },
          assistantMessage: {
            id: `guest-a-${Date.now() + 1}`,
            blueprintId: blueprint.id,
            role: "ASSISTANT",
            content: plan.reply,
            actions: null,
            createdAt: now,
          },
          blueprint,
          skills: await listVisibleBlueprintSummaries(supabase, null),
          switchedToBlueprintId: null,
        }),
        rl
      );
    }

    // Signed-in workspace: persist user message + execute structured workspace actions
    const { data: userMsg, error: userMsgErr } = await supabase
      .from("chat_messages")
      .insert({
        blueprint_id: blueprint.id,
        user_id: user.id,
        role: "USER",
        content: parsed.data.message,
        actions: {},
      })
      .select("id, blueprint_id, role, content, created_at")
      .single();

    if (userMsgErr || !userMsg) {
      throw new Error(userMsgErr?.message || "Failed to persist user message");
    }

    const actions: ChatActionPayload = {};

    if (plan.switchPurposeTo) {
      await updateUserBlueprintPreferences(supabase, user.id, blueprint.id, {
        selectedPurpose: plan.switchPurposeTo,
      });
      actions.switchedPurpose = plan.switchPurposeTo;
    }

    if (plan.completePhaseNumber) {
      const targetPhase = blueprint.phases[plan.completePhaseNumber - 1];
      if (targetPhase && targetPhase.modules.length > 0) {
        const nowIso = new Date().toISOString();
        await supabase.from("user_module_progress").upsert(
          targetPhase.modules.map((m) => ({
            user_id: user.id,
            module_id: m.id,
            blueprint_id: blueprint.id,
            completed: true,
            notes: m.notes || "",
            updated_at: nowIso,
          })),
          { onConflict: "user_id,module_id" }
        );
        actions.completedModules = targetPhase.modules.map((m) => ({
          id: m.id,
          code: m.code,
          title: m.title,
        }));
      }
    }

    if (plan.addResource) {
      const nextOrder = blueprint.resources.length;
      await supabase.from("learning_resources").insert({
        blueprint_id: blueprint.id,
        user_id: user.id,
        order_index: nextOrder,
        category: plan.addResource.category,
        title: plan.addResource.title,
        provider: plan.addResource.provider,
        cost: plan.addResource.cost || "Free",
        phase_label: plan.addResource.phase || "Phase 01",
        purpose_fit: plan.addResource.purposeFit || "Mental Map",
        color: "cobalt",
        description: plan.addResource.desc,
        url: plan.addResource.url || "https://roadmap.sh",
        chapters: [],
      });
      actions.addedResource = {
        title: plan.addResource.title,
        category: plan.addResource.category,
        provider: plan.addResource.provider,
      };
    }

    let createdBlueprintId: string | null = null;
    let finalReply = plan.reply;
    if (plan.generateNewSkill) {
      const billingStatus = await getUserBillingSummary(supabase, user.id);
      if (!billingStatus.canGenerateSkillMap) {
        finalReply = `${plan.reply}\n\nNote: You have reached your ${billingStatus.planName} quota of ${billingStatus.skillMapsLimit} custom AI skill maps. Upgrade to Pro Monthly (100/mo) or Yearly Career Pass (Unlimited) in the Billing panel to generate new custom blueprints.`;
      } else {
        const rawNew = await generateSkillBlueprint({
          skillName: plan.generateNewSkill.skillName,
          experienceLevel: plan.generateNewSkill.experienceLevel,
          purpose: plan.generateNewSkill.purpose,
        });
        const savedNew = await createCustomBlueprintInSupabase(
          supabase,
          user.id,
          rawNew
        );
        await recordSkillMapGenerationUsage(
          createAdminClient() ?? supabase,
          user.id
        );
        createdBlueprintId = savedNew.id;
        actions.generatedSkill = {
          id: savedNew.id,
          slug: savedNew.slug,
          title: savedNew.title,
        };
      }
    }

    const { data: assistantMsg, error: asstErr } = await supabase
      .from("chat_messages")
      .insert({
        blueprint_id: blueprint.id,
        user_id: user.id,
        role: "ASSISTANT",
        content: finalReply,
        actions,
      })
      .select("id, blueprint_id, role, content, created_at")
      .single();

    if (asstErr || !assistantMsg) {
      throw new Error(
        asstErr?.message || "Failed to persist assistant message"
      );
    }

    const [refreshedBlueprint, skills] = await Promise.all([
      getFullBlueprint(supabase, {
        idOrSlug: createdBlueprintId ?? blueprint.id,
        userId: user.id,
      }),
      listVisibleBlueprintSummaries(supabase, user.id),
    ]);

    return applyRateLimitHeaders(
      NextResponse.json({
        guestMode: false,
        userMessage: {
          id: userMsg.id,
          blueprintId: userMsg.blueprint_id,
          role: "USER",
          content: userMsg.content,
          actions: null,
          createdAt: userMsg.created_at,
        },
        assistantMessage: {
          id: assistantMsg.id,
          blueprintId: assistantMsg.blueprint_id,
          role: "ASSISTANT",
          content: assistantMsg.content,
          actions: Object.keys(actions).length > 0 ? actions : null,
          createdAt: assistantMsg.created_at,
        },
        blueprint: refreshedBlueprint,
        skills,
        switchedToBlueprintId: createdBlueprintId,
      }),
      rl
    );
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
    const supabase = await createClient();
    const user = await getVerifiedUser(supabase);

    if (!user) {
      return NextResponse.json(
        { error: "Sign in to clear chat history.", code: "AUTH_REQUIRED" },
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

    const { searchParams } = new URL(req.url);
    const blueprintId = searchParams.get("blueprintId");
    if (!blueprintId) {
      return applyRateLimitHeaders(
        NextResponse.json(
          { error: "blueprintId is required" },
          { status: 400 }
        ),
        rl
      );
    }

    await supabase
      .from("chat_messages")
      .delete()
      .eq("blueprint_id", blueprintId)
      .eq("user_id", user.id);

    return applyRateLimitHeaders(NextResponse.json({ ok: true }), rl);
  } catch (err) {
    console.error("[DELETE /api/chat]", err);
    return NextResponse.json(
      { error: "Failed to clear chat" },
      { status: 500 }
    );
  }
}
