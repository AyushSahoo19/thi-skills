import { prisma } from "@/lib/db";
import {
  BLUEPRINT_INCLUDE,
  serializeBlueprint,
} from "@/lib/skill-serializer";
import { rankCoursesForPurpose } from "@/lib/recommendation-engine";
import { getActiveAiRuntimeInfo } from "@/lib/ai/skill-generator";
import {
  SkillAtlasLandingPage,
  type LandingSkillCardData,
} from "@/components/SkillAtlasLandingPage";
import {
  LEARNING_PURPOSES,
  type LearningPurposeId,
} from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [records, counts] = await Promise.all([
    prisma.skillBlueprint.findMany({
      orderBy: [{ isCustom: "asc" }, { createdAt: "asc" }],
      include: BLUEPRINT_INCLUDE,
    }),
    Promise.all([
      prisma.skillBlueprint.count(),
      prisma.skillPhase.count(),
      prisma.syllabusModule.count(),
      prisma.courseOption.count(),
      prisma.learningResource.count(),
    ]),
  ]);

  const skills: LandingSkillCardData[] = records.map((rec) => {
    const dto = serializeBlueprint(rec);
    const allModules = dto.phases.flatMap((p) => p.modules);

    const topCourseByPurpose = {} as LandingSkillCardData["topCourseByPurpose"];
    LEARNING_PURPOSES.forEach((p) => {
      const top = rankCoursesForPurpose(dto.courses, p.id, dto.heatmapTopics)[0];
      if (top) {
        topCourseByPurpose[p.id] = {
          shortTitle: top.course.shortTitle,
          platform: top.course.platformBadge,
          score: top.compositeScore,
          coverage: top.course.metrics.coverage,
          depth: top.course.metrics.depth,
          handsOn: top.course.metrics.handsOn,
          visual: top.course.metrics.visual,
        };
      }
    });

    return {
      id: dto.id,
      slug: dto.slug,
      title: dto.title,
      domain: dto.domain,
      subtitle: dto.subtitle,
      timeline: dto.timeline,
      selectedPurpose: dto.selectedPurpose as LearningPurposeId,
      isCustom: dto.isCustom,
      generationMode: dto.generationMode,
      phaseCount: dto.phases.length,
      moduleCount: allModules.length,
      completedModuleCount: allModules.filter((m) => m.completed).length,
      courseCount: dto.courses.length,
      resourceCount: dto.resources.length,
      phases: dto.phases.map((ph) => ({
        id: ph.id,
        phaseKey: ph.phaseKey,
        title: ph.title,
        color: ph.color,
        done: ph.modules.filter((m) => m.completed).length,
        total: ph.modules.length,
      })),
      topCourseByPurpose,
    };
  });

  const runtime = getActiveAiRuntimeInfo();

  return (
    <SkillAtlasLandingPage
      skills={skills}
      dbStats={{
        blueprints: counts[0],
        phases: counts[1],
        modules: counts[2],
        courses: counts[3],
        resources: counts[4],
      }}
      aiModeLabel={runtime.provider}
    />
  );
}
