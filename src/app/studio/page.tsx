import { createClient, getVerifiedUser } from "@/lib/supabase/server";
import {
  getDatabaseStats,
  getFullBlueprint,
  listVisibleBlueprintSummaries,
} from "@/lib/blueprint-repo";
import { getActiveAiRuntimeInfo } from "@/lib/ai/skill-generator";
import { getUserBillingSummary } from "@/lib/billing";
import {
  SkillAtlasStudio,
  type WorkspaceTab,
} from "@/components/workspace/SkillAtlasStudio";

export const dynamic = "force-dynamic";

const VALID_TABS = new Set<WorkspaceTab>([
  "visual-map",
  "flow-explainer",
  "course-engine",
  "resources",
  "guidance",
  "ai-chat",
  "architecture",
]);

export default async function StudioPage({
  searchParams,
}: {
  searchParams: Promise<{
    skill?: string;
    tab?: string;
    phase?: string;
    billing?: string;
  }>;
}) {
  const params = await searchParams;
  const requestedSkill = params.skill?.trim();
  const requestedTab =
    params.tab && VALID_TABS.has(params.tab as WorkspaceTab)
      ? (params.tab as WorkspaceTab)
      : "visual-map";
  const requestedPhase = params.phase?.trim() || null;
  const openBilling = Boolean(params.billing);

  const supabase = await createClient();
  const user = await getVerifiedUser(supabase);

  const [selectedBlueprint, fallbackBlueprint, skills, dbStats, billing] =
    await Promise.all([
      requestedSkill
        ? getFullBlueprint(supabase, {
            idOrSlug: requestedSkill,
            userId: user?.id,
          })
        : Promise.resolve(null),
      getFullBlueprint(supabase, { userId: user?.id }),
      listVisibleBlueprintSummaries(supabase, user?.id),
      getDatabaseStats(supabase, user?.id),
      user ? getUserBillingSummary(supabase, user.id) : Promise.resolve(null),
    ]);

  const activeBlueprint = selectedBlueprint ?? fallbackBlueprint;

  if (!activeBlueprint) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#eeeff1] p-6">
        <div className="studio-panel max-w-md p-6 text-center">
          <h1 className="text-[18px] font-semibold text-[#18181b]">
            Supabase Database Initializing
          </h1>
          <p className="mt-2 text-[13px] text-[#5f5f68]">
            No skill blueprints were found yet in Supabase PostgreSQL. Please
            verify the flagship seed migration has been applied.
          </p>
        </div>
      </main>
    );
  }

  return (
    <SkillAtlasStudio
      initialBlueprint={activeBlueprint}
      initialSkills={skills}
      initialTab={requestedTab}
      initialPhaseKey={requestedPhase}
      initialUser={user}
      initialBilling={billing}
      initialOpenBilling={openBilling}
      initialRuntimeStats={{
        runtime: getActiveAiRuntimeInfo(),
        dbStats,
      }}
    />
  );
}
