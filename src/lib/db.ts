import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function resolveDatabaseUrl(): string | undefined {
  const envUrl = process.env.DATABASE_URL?.trim();

  // If a remote database (PostgreSQL / Supabase / Neon) is configured, use it directly.
  if (envUrl && /^postgres(ql)?:\/\//i.test(envUrl)) {
    return envUrl;
  }

  // On Vercel Serverless Functions, /var/task is read-only; copy the pre-seeded
  // SQLite snapshot into writable /tmp on cold start so all reads & writes succeed.
  if (process.env.VERCEL === "1" || process.env.VERCEL_ENV) {
    const tmpDbPath = "/tmp/thi-skills.db";
    if (!fs.existsSync(tmpDbPath)) {
      const candidatePaths = [
        path.join(process.cwd(), "prisma", "seed.db"),
        path.join(process.cwd(), "prisma", "dev.db"),
      ];
      const sourceDb = candidatePaths.find((p) => fs.existsSync(p));
      if (sourceDb) {
        fs.copyFileSync(sourceDb, tmpDbPath);
      }
    }
    return `file:${tmpDbPath}`;
  }

  return envUrl || undefined;
}

function createPrismaClient(): PrismaClient {
  const url = resolveDatabaseUrl();
  return new PrismaClient({
    ...(url ? { datasources: { db: { url } } } : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
