"use client";

import {
  Cpu,
  Database,
  GitBranch,
  Layers,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { LEARNING_PURPOSES, type LearningPurposeId } from "@/lib/types";

export interface RuntimeStats {
  runtime: {
    mode: "LLM" | "SYNTHESIS_ENGINE";
    provider: string;
    model: string;
    sdk: string;
  };
  dbStats: {
    blueprints: number;
    phases: number;
    modules: number;
    courses: number;
    resources: number;
    chatMessages: number;
  };
}

export function ArchitectureDbSection({
  stats,
  selectedPurpose,
}: {
  stats: RuntimeStats;
  selectedPurpose: LearningPurposeId;
}) {
  return (
    <div className="space-y-6">
      {/* Executive Decision Summary */}
      <section className="atlas-card blueprint-subtle-grid p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#104bff]/[0.08] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#104bff]">
              <Cpu className="h-3 w-3" strokeWidth={1.8} />
              AGENTIC AI LAYER &amp; FULL PHASED DATABASE ARCHITECTURE
            </span>
            <h2 className="mt-2 text-[20px] font-semibold tracking-[-0.03em] text-[#18181b]">
              Single-Orchestrator Structured Tool-Calling + Normalized Phased DB
            </h2>
            <p className="mt-1.5 max-w-3xl text-[13px] leading-relaxed text-[#52525b]">
              Following THI&apos;s production architecture benchmark, this
              platform deliberately uses{" "}
              <strong className="font-semibold text-[#18181b]">
                Vercel AI SDK v4 + Zod-validated structured tool orchestration
              </strong>{" "}
              (with automatic routing from Gemini 3.5 Flash / GPT-4o-mini to a
              zero-key local Domain Synthesis Engine) paired with a{" "}
              <strong className="font-semibold text-[#18181b]">
                Supabase Cloud PostgreSQL + Row-Level Security (RLS)
              </strong>{" "}
              (per-user isolated workspaces via Supabase Auth + atomic
              distributed API rate limiting).
            </p>
          </div>

          <div className="shrink-0 rounded-[12px] border border-[#e6e7ec] bg-white px-4 py-3">
            <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#71717a]">
              Active AI Runtime
            </div>
            <div className="mt-1 flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  stats.runtime.mode === "LLM"
                    ? "bg-[#1f9e68]"
                    : "bg-[#104bff]"
                }`}
              />
              <span className="text-[13px] font-semibold text-[#18181b]">
                {stats.runtime.provider}
              </span>
            </div>
            <div className="mt-0.5 font-mono text-[10.5px] text-[#5f5f68]">
              {stats.runtime.model}
            </div>
          </div>
        </div>

        {/* 4-Stage Agentic Pipeline Flow */}
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-4">
          {[
            {
              step: "01 · INTENT & CONTEXT",
              title: "Purpose + Mastery State",
              desc: "Reads active SkillBlueprint, chosen Learning Purpose, checked SyllabusModules, and Course Heatmap gaps from Prisma.",
              icon: Sparkles,
            },
            {
              step: "02 · SCORING ENGINE",
              title: "Transparent Course Ranker",
              desc: "Applies purpose-weighted rubric (Coverage, Depth, Hands-On, Visual) so every verdict is explainable & reproducible.",
              icon: Zap,
            },
            {
              step: "03 · AGENTIC TOOL CALLS",
              title: "Zod-Validated Actions",
              desc: "AI Copilot can switch purpose, check off phases, save new resources, or synthesize brand-new SkillBlueprints safely.",
              icon: GitBranch,
            },
            {
              step: "04 · PHASED PERSISTENCE",
              title: "Relational Sync (SQLite → PG)",
              desc: "Every syllabus check, custom skill, resource, and chat turn persists transactionally across normalized tables.",
              icon: ShieldCheck,
            },
          ].map((stage) => {
            const Icon = stage.icon;
            return (
              <div
                key={stage.step}
                className="rounded-[12px] border border-[#e6e7ec] bg-white p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#104bff]">
                    {stage.step}
                  </span>
                  <Icon className="h-3.5 w-3.5 text-[#71717a]" strokeWidth={1.7} />
                </div>
                <div className="mt-2 text-[13.5px] font-semibold text-[#18181b]">
                  {stage.title}
                </div>
                <p className="mt-1 text-[12px] leading-relaxed text-[#5f5f68]">
                  {stage.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Live Normalized Phased Database Table Inspector */}
      <section className="atlas-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#eceef2] px-5 py-4">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#1f9e68]">
              <Database className="h-3.5 w-3.5" strokeWidth={1.7} />
              LIVE PRISMA DATABASE TELEMETRY
            </div>
            <h3 className="mt-0.5 text-[16px] font-semibold tracking-[-0.02em] text-[#18181b]">
              Full Phased Relational Schema (6 Normalized Tables)
            </h3>
          </div>
          <span className="rounded-full bg-[#1f9e68]/10 px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-[#16794a]">
            Connected · SQLite (Supabase PG Ready)
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-3 lg:grid-cols-6">
          {[
            {
              table: "SkillBlueprint",
              count: stats.dbStats.blueprints,
              role: "Skills, purposes & visual maps",
            },
            {
              table: "SkillPhase",
              count: stats.dbStats.phases,
              role: "Sequenced stages & triads",
            },
            {
              table: "SyllabusModule",
              count: stats.dbStats.modules,
              role: "Topic units & mastery state",
            },
            {
              table: "CourseOption",
              count: stats.dbStats.courses,
              role: "Cross-platform scores & verdicts",
            },
            {
              table: "LearningResource",
              count: stats.dbStats.resources,
              role: "Segregated books, visuals & labs",
            },
            {
              table: "ChatMessage",
              count: stats.dbStats.chatMessages,
              role: "Grounded AI chat & actions",
            },
          ].map((row) => (
            <div
              key={row.table}
              className="rounded-[12px] border border-[#eceef2] bg-[#fafafa] p-3.5"
            >
              <div className="font-mono text-[10.5px] font-semibold text-[#104bff]">
                {row.table}
              </div>
              <div className="mt-1 font-mono text-[22px] font-bold text-[#18181b]">
                {row.count}
              </div>
              <div className="mt-0.5 text-[11px] leading-snug text-[#71717a]">
                {row.role}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Transparent Course Recommendation Weighting Table */}
      <section className="atlas-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#eceef2] px-5 py-4">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#6a4cf5]">
              <Layers className="h-3.5 w-3.5" strokeWidth={1.7} />
              RECOMMENDATION ENGINE WEIGHTS
            </div>
            <h3 className="mt-0.5 text-[16px] font-semibold tracking-[-0.02em] text-[#18181b]">
              How Each Learning Purpose Re-Ranks Cross-Platform Courses
            </h3>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-[12.5px]">
            <thead>
              <tr className="border-b border-[#eceef2] bg-[#f8f9fa] font-mono text-[10px] uppercase tracking-wider text-[#71717a]">
                <th className="px-4 py-3 font-medium">Learning Purpose</th>
                <th className="px-4 py-3 font-medium">Coverage Weight</th>
                <th className="px-4 py-3 font-medium">Depth Weight</th>
                <th className="px-4 py-3 font-medium">Hands-On Weight</th>
                <th className="px-4 py-3 font-medium">Visual Weight</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0f0f3]">
              {LEARNING_PURPOSES.map((p) => {
                const isActive = p.id === selectedPurpose;
                return (
                  <tr
                    key={p.id}
                    className={isActive ? "bg-[#104bff]/[0.04]" : ""}
                  >
                    <td className="px-4 py-3 font-medium text-[#18181b]">
                      {p.title}
                      {isActive && (
                        <span className="ml-2 rounded-full bg-[#104bff] px-2 py-0.5 font-mono text-[9.5px] text-white">
                          Active
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-[#3f3f46]">
                      {Math.round(p.weights.coverage * 100)}%
                    </td>
                    <td className="px-4 py-3 font-mono text-[#3f3f46]">
                      {Math.round(p.weights.depth * 100)}%
                    </td>
                    <td className="px-4 py-3 font-mono text-[#3f3f46]">
                      {Math.round(p.weights.handsOn * 100)}%
                    </td>
                    <td className="px-4 py-3 font-mono text-[#3f3f46]">
                      {Math.round(p.weights.visual * 100)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
