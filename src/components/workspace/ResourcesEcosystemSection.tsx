"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  BookMarked,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  FileText,
  GraduationCap,
  Wrench,
} from "lucide-react";
import {
  TONE_CLASSES,
  type AccentTone,
  type ResourceCategory,
  type SkillBlueprintDTO,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type TabFilter = "all" | ResourceCategory;

const CATEGORY_TABS: Array<{
  id: TabFilter;
  label: string;
  icon: typeof BookOpen;
}> = [
  { id: "all", label: "All Resources", icon: BookOpen },
  { id: "course", label: "Courses", icon: GraduationCap },
  { id: "book", label: "Books", icon: BookMarked },
  { id: "article", label: "Articles & Papers", icon: FileText },
  { id: "visual", label: "Interactive Visuals", icon: Eye },
  { id: "project", label: "Projects & Labs", icon: Wrench },
];

export function ResourcesEcosystemSection({
  blueprint,
  focusedResourceId = null,
  focusedCategory = null,
}: {
  blueprint: SkillBlueprintDTO;
  focusedResourceId?: string | null;
  focusedCategory?: ResourceCategory | null;
}) {
  const [activeTab, setActiveTab] = useState<TabFilter>(
    focusedCategory ?? "all"
  );
  const [costFilter, setCostFilter] = useState<"all" | "free" | "paid">("all");
  const [openChapters, setOpenChapters] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (focusedCategory) {
      setActiveTab(focusedCategory);
      setCostFilter("all");
    }
    if (focusedResourceId) {
      setOpenChapters((prev) => ({ ...prev, [focusedResourceId]: true }));
      setTimeout(() => {
        const el = document.getElementById(
          `resource-card-${focusedResourceId}`
        );
        if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 90);
    }
  }, [focusedResourceId, focusedCategory]);

  const counts = useMemo(() => {
    const map: Record<TabFilter, number> = {
      all: blueprint.resources.length,
      course: 0,
      book: 0,
      article: 0,
      visual: 0,
      project: 0,
    };
    blueprint.resources.forEach((r) => {
      if (map[r.category] !== undefined) map[r.category] += 1;
    });
    return map;
  }, [blueprint.resources]);

  const filtered = useMemo(() => {
    return blueprint.resources.filter((r) => {
      if (activeTab !== "all" && r.category !== activeTab) return false;
      if (costFilter === "free" && !r.cost.toLowerCase().includes("free"))
        return false;
      if (costFilter === "paid" && r.cost.toLowerCase().includes("free"))
        return false;
      return true;
    });
  }, [blueprint.resources, activeTab, costFilter]);

  return (
    <div className="space-y-6">
      {/* Segregated Category Filter Bar */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORY_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-[10px] border px-3 py-1.5 text-[12px] font-medium transition",
                  active
                    ? "border-[#18181b] bg-[#18181b] text-white"
                    : "border-[#e4e4e7] bg-white text-[#52525b] hover:bg-[#f4f4f6]"
                )}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.7} />
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.2 font-mono text-[10px]",
                    active
                      ? "bg-white/20 text-white"
                      : "bg-[#f1f2f5] text-[#71717a]"
                  )}
                >
                  {counts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="segmented-track inline-flex shrink-0 items-center self-start lg:self-auto">
          {(["all", "free", "paid"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setCostFilter(mode)}
              className={cn(
                "px-2.5 py-1 text-[11.5px] font-medium capitalize transition",
                costFilter === mode
                  ? "segmented-pill-active"
                  : "text-[#5f5f68] hover:text-[#18181b]"
              )}
            >
              {mode === "all" ? "All Costs" : mode}
            </button>
          ))}
        </div>
      </div>

      {/* Segregated Resource Cards Grid */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((res) => {
          const tone =
            TONE_CLASSES[res.color as AccentTone] ?? TONE_CLASSES.cobalt;
          const hasChapters =
            res.chaptersSummary && res.chaptersSummary.length > 0;
          const isChaptersOpen = Boolean(openChapters[res.id]);

          return (
            <article
              key={res.id}
              id={`resource-card-${res.id}`}
              className={cn(
                "atlas-card scroll-mt-24 flex flex-col justify-between p-4 transition hover:border-[#d4d4d8]",
                focusedResourceId === res.id &&
                  "border-[#104bff] bg-[#fafcff] ring-2 ring-[#104bff]/25"
              )}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    {res.monogram ? (
                      <span
                        className={cn(
                          "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border font-mono text-[10.5px] font-bold tracking-tight",
                          tone.badge
                        )}
                      >
                        {res.monogram.slice(0, 5)}
                      </span>
                    ) : (
                      <span
                        className={cn(
                          "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] border",
                          tone.badge
                        )}
                      >
                        {res.category === "visual" ? (
                          <Eye className="h-4 w-4" strokeWidth={1.7} />
                        ) : res.category === "article" ? (
                          <FileText className="h-4 w-4" strokeWidth={1.7} />
                        ) : res.category === "project" ? (
                          <Wrench className="h-4 w-4" strokeWidth={1.7} />
                        ) : (
                          <BookOpen className="h-4 w-4" strokeWidth={1.7} />
                        )}
                      </span>
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#71717a]">
                          {res.category}
                        </span>
                        <span className="text-[#d4d4d8]">·</span>
                        <span className="font-mono text-[9.5px] text-[#52525b]">
                          {res.phase}
                        </span>
                      </div>
                      <p className="truncate text-[11.5px] text-[#71717a]">
                        {res.provider}
                      </p>
                    </div>
                  </div>

                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-medium",
                      res.cost.toLowerCase().includes("free")
                        ? "bg-[#1f9e68]/10 text-[#16794a]"
                        : "bg-[#f4f4f6] text-[#52525b]"
                    )}
                  >
                    {res.cost}
                  </span>
                </div>

                <h3 className="mt-3 text-[14.5px] font-semibold leading-snug tracking-[-0.015em] text-[#18181b]">
                  {res.title}
                </h3>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#5f5f68]">
                  {res.desc}
                </p>

                {hasChapters && (
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenChapters((prev) => ({
                          ...prev,
                          [res.id]: !prev[res.id],
                        }))
                      }
                      className="inline-flex items-center gap-1 font-mono text-[10.5px] font-medium text-[#104bff] hover:underline"
                    >
                      {isChaptersOpen ? (
                        <>
                          Hide chapter roadmap
                          <ChevronUp className="h-3.5 w-3.5" />
                        </>
                      ) : (
                        <>
                          Inspect chapter breakdown ({res.chaptersSummary!.length})
                          <ChevronDown className="h-3.5 w-3.5" />
                        </>
                      )}
                    </button>
                    {isChaptersOpen && (
                      <ul className="mt-2 space-y-1.5 rounded-[9px] bg-[#f7f7f8] p-3 text-[11.5px] leading-relaxed text-[#3f3f46]">
                        {res.chaptersSummary!.map((ch, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#104bff]" />
                            <span>{ch}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#f2f2f5] pt-3">
                <span className="rounded-md bg-[#f4f4f6] px-2 py-0.5 font-mono text-[10px] text-[#52525b]">
                  Fit: {res.purposeFit}
                </span>
                <a
                  href={res.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-[#18181b] transition hover:text-[#104bff]"
                >
                  Open
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.8} />
                </a>
              </div>
            </article>
          );
        })}
      </div>

      {/* Quick Decision Lookup Matrix */}
      <section className="atlas-card overflow-hidden">
        <div className="flex flex-col justify-between gap-2 border-b border-[#eceef2] px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#104bff]">
              <Compass className="h-3.5 w-3.5" strokeWidth={1.7} />
              FAST ORIENTATION
            </div>
            <h3 className="mt-0.5 text-[16px] font-semibold tracking-[-0.02em] text-[#18181b]">
              Quick Decision Lookup Matrix
            </h3>
          </div>
          <span className="font-mono text-[11px] text-[#71717a]">
            Match immediate need → exact entry point
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-[#eceef2] bg-[#f8f9fa] font-mono text-[10px] uppercase tracking-wider text-[#71717a]">
                <th className="px-5 py-3 font-medium">
                  If your immediate requirement is…
                </th>
                <th className="px-5 py-3 font-medium">
                  Best starting resource
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0f0f3]">
              {blueprint.decisionMatrix.map((row, idx) => (
                <tr key={idx} className="hover:bg-[#fafbff]">
                  <td className="px-5 py-3.5 text-[#3f3f46]">
                    {row.requirement}
                  </td>
                  <td className="px-5 py-3.5">
                    <a
                      href={row.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-[#104bff] hover:underline"
                    >
                      <span>{row.recommendation}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
