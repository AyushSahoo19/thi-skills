import fs from "node:fs";
import path from "node:path";
import { prisma } from "../src/lib/db";
import {
  persistBlueprintToDb,
  type RawBlueprintInput,
} from "../src/lib/skill-serializer";

async function main() {
  const seedFilePath = path.join(
    __dirname,
    "seed-data",
    "flagship-skills.json"
  );
  const rawSkills = JSON.parse(
    fs.readFileSync(seedFilePath, "utf8")
  ) as RawBlueprintInput[];

  let createdCount = 0;
  let skippedCount = 0;

  for (const skill of rawSkills) {
    const slug = skill.id || skill.slug || "";
    const existing = await prisma.skillBlueprint.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (existing) {
      skippedCount += 1;
      continue;
    }

    await persistBlueprintToDb({
      ...skill,
      slug,
      isCustom: false,
      generationMode: "CURATED",
    });
    createdCount += 1;
  }

  console.log(
    `[THI SkillAtlas Seed] Seeded ${createdCount} new flagship skills (${skippedCount} already existed).`
  );
}

main()
  .catch((err) => {
    console.error("[THI SkillAtlas Seed] Failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
