import { prisma } from "@/lib/db";
import {
  BLUEPRINT_INCLUDE,
  listSkillSummaries,
  serializeBlueprint,
} from "@/lib/skill-serializer";
import { getActiveAiRuntimeInfo } from "@/lib/ai/skill-generator";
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
  searchParams: Promise<{ skill?: string; tab?: string; phase?: string }>;
}) {
  const params = await searchParams;
  const requestedSkill = params.skill?.trim();
  const requestedTab =
    params.tab && VALID_TABS.has(params.tab as WorkspaceTab)
      ? (params.tab as WorkspaceTab)
      : "visual-map";
  const requestedPhase = params.phase?.trim() || null;

  const [selectedRecord, fallbackRecord, skills, counts] = await Promise.all([
    requestedSkill
      ? prisma.skillBlueprint.findFirst({
          where: {
            OR: [{ slug: requestedSkill }, { id: requestedSkill }],
          },
          include: BLUEPRINT_INCLUDE,
        })
      : Promise.resolve(null),
    prisma.skillBlueprint.findFirst({
      orderBy: [{ isCustom: "asc" }, { createdAt: "asc" }],
      include: BLUEPRINT_INCLUDE,
    }),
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

  const activeRecord = selectedRecord ?? fallbackRecord;

  if (!activeRecord) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#eeeff1] p-6">
        <div className="studio-panel max-w-md p-6 text-center">
          <h1 className="text-[18px] font-semibold text-[#18181b]">
            Database Not Seeded Yet
          </h1>
          <p className="mt-2 text-[13px] text-[#5f5f68]">
            Run{" "}
            <code className="rounded bg-[#f4f4f6] px-1.5 py-0.5 font-mono">
              npm run db:seed
            </code>{" "}
            to load the flagship skill blueprints.
          </p>
        </div>
      </main>
    );
  }

  return (
    <SkillAtlasStudio
      initialBlueprint={serializeBlueprint(activeRecord)}
      initialSkills={skills}
      initialTab={requestedTab}
      initialPhaseKey={requestedPhase}
      initialRuntimeStats={{
        runtime: getActiveAiRuntimeInfo(),
        dbStats: {
          blueprints: counts[0],
          phases: counts[1],
          modules: counts[2],
          courses: counts[3],
          resources: counts[4],
          chatMessages: counts[5],
        },
      }}
    />
  );
}
