"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bot,
  Brain,
  Check,
  Code2,
  Compass,
  Cpu,
  Database,
  FileText,
  FolderOpen,
  GitBranch,
  GraduationCap,
  Layers,
  Network,
  Search,
  Shield,
  Sigma,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  getDomainExplorerForSkill,
  type DomainGroup,
} from "@/lib/domain-taxonomy";
import {
  getCoursesCoveringConcept,
  type CourseCoverageTag,
} from "@/lib/recommendation-engine";
import {
  TONE_CLASSES,
  type AccentTone,
  type SkillBlueprintDTO,
} from "@/lib/types";
import { cn } from "@/lib/utils";

function DomainIcon({
  icon,
  className = "h-4 w-4",
}: {
  icon: DomainGroup["icon"];
  className?: string;
}) {
  switch (icon) {
    case "sigma":
      return <Sigma className={className} strokeWidth={1.8} />;
    case "network":
      return <Network className={className} strokeWidth={1.8} />;
    case "chart":
      return <TrendingUp className={className} strokeWidth={1.8} />;
    case "brain":
      return <Brain className={className} strokeWidth={1.8} />;
    case "sparkles":
      return <Sparkles className={className} strokeWidth={1.8} />;
    case "cpu":
      return <Cpu className={className} strokeWidth={1.8} />;
    case "database":
      return <Database className={className} strokeWidth={1.8} />;
    case "bot":
      return <Bot className={className} strokeWidth={1.8} />;
    case "shield":
      return <Shield className={className} strokeWidth={1.8} />;
    case "code":
      return <Code2 className={className} strokeWidth={1.8} />;
    case "layers":
      return <Layers className={className} strokeWidth={1.8} />;
    default:
      return <Compass className={className} strokeWidth={1.8} />;
  }
}

function shortDomainName(name: string): string {
  const clean = name
    .replace(/Mathematical & computational foundations/i, "Math Foundations")
    .replace(/Classical artificial intelligence/i, "Classical AI")
    .replace(/Deep learning & neural architectures/i, "Deep Learning")
    .replace(/Generative AI & foundation models/i, "Generative AI")
    .replace(/Model training, fine-tuning & alignment/i, "Training & Alignment")
    .replace(/Inference & AI infrastructure/i, "Inference & Infra")
    .replace(/Knowledge & context engineering/i, "Context & RAG")
    .replace(/Agentic workflows, tools & safety/i, "Agentic Systems");
  return clean.length > 22 ? `${clean.slice(0, 21)}…` : clean;
}

function CourseCoveragePill({ tag }: { tag: CourseCoverageTag }) {
  const toneClass =
    tag.level === "deep"
      ? "border-[#104bff]/25 bg-[#104bff]/[0.08] text-[#104bff]"
      : tag.level === "core"
        ? "border-[#1f9e68]/25 bg-[#1f9e68]/[0.09] text-[#16794a]"
        : "border-[#d97706]/25 bg-[#d97706]/[0.08] text-[#b45309]";

  return (
    <a
      href={tag.url}
      target="_blank"
      rel="noreferrer"
      onClick={(e) => e.stopPropagation()}
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium transition hover:opacity-80",
        toneClass
      )}
      title={`${tag.shortTitle} (${tag.platform}) — ${tag.level.toUpperCase()} coverage`}
    >
      <span>{tag.shortTitle}</span>
      <span className="opacity-70">· {tag.level}</span>
    </a>
  );
}

export function DomainExplorerSection({
  blueprint,
  onJumpToPhase,
  onOpenCourseEngine,
}: {
  blueprint: SkillBlueprintDTO;
  onJumpToPhase: (phaseKey: string) => void;
  onOpenCourseEngine?: () => void;
}) {
  const explorer = useMemo(
    () => getDomainExplorerForSkill(blueprint),
    [blueprint]
  );

  const [activeDomainId, setActiveDomainId] = useState<string>(
    explorer.domains[0]?.id ?? ""
  );
  const [query, setQuery] = useState("");
  const [courseFilter, setCourseFilter] = useState<string>("all");
  const [checkedConcepts, setCheckedConcepts] = useState<
    Record<string, boolean>
  >(() => {
    const init: Record<string, boolean> = {};
    explorer.domains.forEach((d) =>
      d.subfields.forEach((sf) =>
        sf.concepts.forEach((c) => {
          if (c.defaultChecked) init[c.id] = true;
        })
      )
    );
    return init;
  });

  useEffect(() => {
    if (
      !explorer.domains.some((d) => d.id === activeDomainId) &&
      explorer.domains[0]
    ) {
      setActiveDomainId(explorer.domains[0].id);
    }
  }, [blueprint.id, explorer.domains, activeDomainId]);

  // Precompute course coverage tags for every concept
  const coverageByConceptId = useMemo(() => {
    const map: Record<string, CourseCoverageTag[]> = {};
    explorer.domains.forEach((d) =>
      d.subfields.forEach((sf) =>
        sf.concepts.forEach((c) => {
          map[c.id] = getCoursesCoveringConcept(
            blueprint,
            `${d.name} ${sf.name} ${c.name} ${c.summary}`,
            c.phaseKey
          );
        })
      )
    );
    return map;
  }, [explorer.domains, blueprint]);

  const stats = useMemo(() => {
    let subfields = 0;
    let concepts = 0;
    let mastered = 0;
    explorer.domains.forEach((d) => {
      subfields += d.subfields.length;
      d.subfields.forEach((sf) => {
        concepts += sf.concepts.length;
        sf.concepts.forEach((c) => {
          if (checkedConcepts[c.id]) mastered += 1;
        });
      });
    });
    return {
      domains: explorer.domains.length,
      subfields,
      concepts,
      mastered,
    };
  }, [explorer.domains, checkedConcepts]);

  const isFilteringGlobally =
    Boolean(query.trim()) || courseFilter !== "all";

  const activeDomainIdx = Math.max(
    0,
    explorer.domains.findIndex((d) => d.id === activeDomainId)
  );
  const selectedDomain =
    explorer.domains[activeDomainIdx] ?? explorer.domains[0];

  const domainsToDisplay = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sourceDomains = isFilteringGlobally
      ? explorer.domains
      : selectedDomain
        ? [selectedDomain]
        : [];

    return sourceDomains
      .map((domain) => {
        const domainMatches = !q || domain.name.toLowerCase().includes(q);
        const matchingSubfields = domain.subfields
          .map((sf) => {
            const sfMatches = !q || sf.name.toLowerCase().includes(q);
            const matchingConcepts = sf.concepts.filter((c) => {
              const tags = coverageByConceptId[c.id] ?? [];
              const courseMatches =
                courseFilter === "all" ||
                tags.some((t) => t.courseKey === courseFilter);
              if (!courseMatches) return false;
              if (!q) return true;
              return (
                domainMatches ||
                sfMatches ||
                c.name.toLowerCase().includes(q) ||
                c.summary.toLowerCase().includes(q) ||
                tags.some((t) => t.shortTitle.toLowerCase().includes(q))
              );
            });
            return { ...sf, concepts: matchingConcepts };
          })
          .filter((sf) => sf.concepts.length > 0);

        return { ...domain, subfields: matchingSubfields };
      })
      .filter((d) => d.subfields.length > 0);
  }, [
    explorer.domains,
    selectedDomain,
    isFilteringGlobally,
    query,
    courseFilter,
    coverageByConceptId,
  ]);

  function toggleConceptCheck(id: string) {
    setCheckedConcepts((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <div className="space-y-5">
      {/* Main Tabbed Domain Explorer Card */}
      <section className="atlas-card overflow-hidden">
        {/* Top Header + Search + Horizontal Domain Selector Buttons */}
        <div className="border-b border-[#eceef2] bg-white px-5 py-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#104bff]">
                <GitBranch className="h-3.5 w-3.5" strokeWidth={1.8} />
                DOMAIN EXPLORER · SELECT A DOMAIN TO INSPECT CONCEPTS &amp;
                COURSES
              </div>
              <h2 className="mt-1 text-[19px] font-semibold tracking-[-0.025em] text-[#09090b]">
                Domain explorer
              </h2>
              <p className="mt-0.5 font-mono text-[11px] text-[#6b6b76]">
                {stats.domains} major domains · {stats.subfields} subfields ·{" "}
                {stats.concepts} concept entries · {stats.mastered} checked
              </p>
            </div>

            {onOpenCourseEngine && (
              <button
                type="button"
                onClick={onOpenCourseEngine}
                className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-[9px] border border-[#104bff]/25 bg-[#104bff]/[0.06] px-3 py-1.5 text-[12px] font-medium text-[#104bff] transition hover:bg-[#104bff] hover:text-white"
              >
                <GraduationCap className="h-3.5 w-3.5" strokeWidth={1.8} />
                Open Course Engine
              </button>
            )}
          </div>

          {/* Search & Course Filter Bar */}
          <div className="mt-4 flex flex-col gap-2.5 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8c8c96]"
                strokeWidth={1.7}
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search across all domains (e.g., RAG, CNN, optimization, CS50, Karpathy)...`}
                className="h-9 w-full rounded-full border border-[#e4e4e7] bg-[#f8f9fb] pl-10 pr-4 text-[12.5px] text-[#18181b] placeholder:text-[#8c8c96] transition focus:border-[#104bff] focus:bg-white focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter concepts by covering course"
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              className="h-9 rounded-full border border-[#e4e4e7] bg-white px-3.5 text-[12px] font-medium text-[#18181b] outline-none focus:border-[#104bff]"
            >
              <option value="all">Covered by: Any Course</option>
              {blueprint.courses.map((c) => (
                <option key={c.courseKey} value={c.courseKey}>
                  Covered by: {c.shortTitle}
                </option>
              ))}
            </select>
          </div>

          {/* HORIZONTAL DOMAIN BUTTONS AT THE TOP */}
          <div
            role="tablist"
            aria-label="Select major domain"
            className="no-scrollbar mt-4 flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
          >
            {explorer.domains.map((domain, idx) => {
              const selected =
                !isFilteringGlobally && domain.id === selectedDomain?.id;
              const count = domain.subfields.reduce(
                (acc, sf) => acc + sf.concepts.length,
                0
              );
              return (
                <button
                  key={domain.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setQuery("");
                    setCourseFilter("all");
                    setActiveDomainId(domain.id);
                  }}
                  className={cn(
                    "inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-[9px] border px-3 py-1.5 text-[12px] font-medium transition-all",
                    selected
                      ? "border-[#104bff] bg-[#104bff] text-white shadow-[0_2px_10px_rgba(16,75,255,0.25)]"
                      : "border-[#e4e4e7] bg-[#fafbfc] text-[#3f3f46] hover:border-[#104bff]/40 hover:bg-white hover:text-[#104bff]"
                  )}
                >
                  <DomainIcon
                    icon={domain.icon}
                    className={cn(
                      "h-3.5 w-3.5 shrink-0",
                      selected ? "text-white" : "text-[#71717a]"
                    )}
                  />
                  <span>
                    {idx + 1}. {shortDomainName(domain.name)}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.2 font-mono text-[9.5px]",
                      selected
                        ? "bg-white/20 text-white"
                        : "bg-[#eceef2] text-[#71717a]"
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ACTIVE DOMAIN SECTION-BASED CARD CONTENT */}
        <div className="space-y-5 bg-[#fafbfc] p-5">
          {domainsToDisplay.length === 0 ? (
            <div className="rounded-[13px] border border-dashed border-[#d4d4d8] bg-white p-8 text-center text-[13px] text-[#71717a]">
              No concepts matched your filter. Click any Domain button above or
              clear the search bar.
            </div>
          ) : (
            domainsToDisplay.map((domain) => {
              const tone =
                TONE_CLASSES[domain.color as AccentTone] ?? TONE_CLASSES.cobalt;
              const domainConcepts = domain.subfields.flatMap(
                (sf) => sf.concepts
              );
              const domainChecked = domainConcepts.filter(
                (c) => checkedConcepts[c.id]
              ).length;

              // Aggregate top courses covering this domain
              const domainCourseMap = new Map<string, CourseCoverageTag>();
              domainConcepts.forEach((c) => {
                (coverageByConceptId[c.id] ?? []).forEach((tag) => {
                  const prev = domainCourseMap.get(tag.courseKey);
                  if (
                    !prev ||
                    (tag.level === "deep" && prev.level !== "deep")
                  ) {
                    domainCourseMap.set(tag.courseKey, tag);
                  }
                });
              });
              const topDomainCourses = Array.from(
                domainCourseMap.values()
              ).slice(0, 4);

              return (
                <div key={domain.id} className="space-y-4">
                  {/* Domain Hero Banner Card */}
                  <div className="rounded-[14px] border border-[#e6e7ec] bg-white p-4 sm:p-5">
                    <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                      <div className="flex items-start gap-3.5">
                        <span
                          className={cn(
                            "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] border",
                            tone.badge
                          )}
                        >
                          <DomainIcon icon={domain.icon} className="h-5 w-5" />
                        </span>
                        <div>
                          <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#71717a]">
                            {domain.subfields.length} SUBFIELDS ·{" "}
                            {domainConcepts.length} CONCEPTS · {domainChecked}/
                            {domainConcepts.length} CHECKED
                          </div>
                          <h3 className="mt-0.5 text-[18px] font-semibold tracking-[-0.025em] text-[#09090b]">
                            {domain.name}
                          </h3>
                        </div>
                      </div>

                      {!isFilteringGlobally && (
                        <div className="inline-flex shrink-0 items-center self-start rounded-[9px] border border-[#e4e4e7] bg-[#f8f9fa] p-0.5 lg:self-center">
                          <button
                            type="button"
                            disabled={activeDomainIdx === 0}
                            onClick={() =>
                              setActiveDomainId(
                                explorer.domains[activeDomainIdx - 1].id
                              )
                            }
                            className="inline-flex h-7 items-center gap-1 rounded-[7px] px-2 text-[11.5px] font-medium text-[#3f3f46] transition hover:bg-white disabled:opacity-35"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            Prev
                          </button>
                          <button
                            type="button"
                            disabled={
                              activeDomainIdx >= explorer.domains.length - 1
                            }
                            onClick={() =>
                              setActiveDomainId(
                                explorer.domains[activeDomainIdx + 1].id
                              )
                            }
                            className="inline-flex h-7 items-center gap-1 rounded-[7px] px-2 text-[11.5px] font-medium text-[#3f3f46] transition hover:bg-white disabled:opacity-35"
                          >
                            Next
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Top Courses Covering This Domain */}
                    {topDomainCourses.length > 0 && (
                      <div className="mt-3.5 flex flex-wrap items-center gap-1.5 border-t border-[#f0f0f3] pt-3">
                        <span className="mr-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#71717a]">
                          Covered by:
                        </span>
                        {topDomainCourses.map((tag) => (
                          <CourseCoveragePill key={tag.courseKey} tag={tag} />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Subfield Sections */}
                  <div className="space-y-4">
                    {domain.subfields.map((subfield) => (
                      <div
                        key={subfield.id}
                        className="rounded-[14px] border border-[#e6e7ec] bg-white p-4"
                      >
                        <div className="mb-3 flex items-center justify-between border-b border-[#f0f0f3] pb-2.5">
                          <div className="flex items-center gap-2 text-[14px] font-semibold text-[#18181b]">
                            <FolderOpen
                              className="h-4 w-4 text-[#104bff]"
                              strokeWidth={1.8}
                            />
                            <span>{subfield.name}</span>
                          </div>
                          <span className="rounded-full bg-[#f4f4f6] px-2 py-0.5 font-mono text-[10.5px] font-medium text-[#52525b]">
                            {subfield.concepts.length} concepts
                          </span>
                        </div>

                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                          {subfield.concepts.map((concept) => {
                            const isChecked = Boolean(
                              checkedConcepts[concept.id]
                            );
                            const tags = coverageByConceptId[concept.id] ?? [];

                            return (
                              <div
                                key={concept.id}
                                onClick={() => toggleConceptCheck(concept.id)}
                                className={cn(
                                  "flex cursor-pointer flex-col justify-between rounded-[12px] border p-3.5 transition",
                                  isChecked
                                    ? "border-[#1f9e68]/40 bg-[#f4fbf7]"
                                    : "border-[#eceef2] bg-[#fafbfc] hover:border-[#104bff]/35 hover:bg-white"
                                )}
                              >
                                <div>
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="flex items-start gap-2">
                                      <FileText
                                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8c8c96]"
                                        strokeWidth={1.7}
                                      />
                                      <h4 className="text-[13.5px] font-semibold leading-snug text-[#18181b]">
                                        {concept.name}
                                      </h4>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        toggleConceptCheck(concept.id);
                                      }}
                                      aria-label={`Mark ${concept.name} as understood`}
                                      className={cn(
                                        "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition",
                                        isChecked
                                          ? "border-[#1f9e68]/30 bg-[#1f9e68]/15 text-[#16794a]"
                                          : "border-[#e4e4e7] bg-white text-transparent hover:border-[#1f9e68]/50 hover:text-[#1f9e68]/50"
                                      )}
                                    >
                                      <Check
                                        className="h-3.5 w-3.5"
                                        strokeWidth={2.2}
                                      />
                                    </button>
                                  </div>

                                  <p className="mt-1.5 pl-5 text-[12px] leading-relaxed text-[#5f5f68]">
                                    {concept.summary}
                                  </p>
                                </div>

                                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#eceef2] pl-5 pt-2.5">
                                  <div className="flex flex-wrap items-center gap-1">
                                    {tags.map((tag) => (
                                      <CourseCoveragePill
                                        key={tag.courseKey}
                                        tag={tag}
                                      />
                                    ))}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onJumpToPhase(concept.phaseKey);
                                    }}
                                    className="rounded-md bg-[#f1f2f5] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#3f3f46] transition hover:bg-[#104bff] hover:text-white"
                                  >
                                    {concept.phaseKey.replace(
                                      "phase-",
                                      "Phase 0"
                                    )}{" "}
                                    →
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Clean Domain-to-Course Coverage Summary Table */}
      <section className="atlas-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#eceef2] px-5 py-3.5">
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#71717a]">
              DOMAIN-TO-COURSE COVERAGE TABLE
            </div>
            <h3 className="mt-0.5 text-[15.5px] font-semibold tracking-[-0.02em] text-[#18181b]">
              Major Domains, Subfields &amp; Courses That Cover Them
            </h3>
          </div>
          <span className="font-mono text-[11px] text-[#71717a]">
            {stats.mastered}/{stats.concepts} checked
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse text-left text-[12.5px]">
            <thead>
              <tr className="border-b border-[#eceef2] bg-[#f8f9fa] font-mono text-[10px] uppercase tracking-wider text-[#71717a]">
                <th className="px-4 py-3 font-medium">Major Domain</th>
                <th className="px-4 py-3 font-medium">Subfields Included</th>
                <th className="px-4 py-3 font-medium">
                  Courses Covering This Domain
                </th>
                <th className="px-4 py-3 font-medium text-right">
                  Linked Phase
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0f0f3]">
              {explorer.domains.map((domain) => {
                const domainConcepts = domain.subfields.flatMap(
                  (sf) => sf.concepts
                );
                const courseMap = new Map<string, CourseCoverageTag>();
                domainConcepts.forEach((c) => {
                  (coverageByConceptId[c.id] ?? []).forEach((tag) => {
                    const prev = courseMap.get(tag.courseKey);
                    if (
                      !prev ||
                      (tag.level === "deep" && prev.level !== "deep")
                    ) {
                      courseMap.set(tag.courseKey, tag);
                    }
                  });
                });
                const courses = Array.from(courseMap.values()).slice(0, 3);
                const primaryPhase =
                  domain.subfields[0]?.concepts[0]?.phaseKey || "phase-1";

                return (
                  <tr
                    key={domain.id}
                    onClick={() => {
                      setQuery("");
                      setCourseFilter("all");
                      setActiveDomainId(domain.id);
                    }}
                    className={cn(
                      "cursor-pointer transition hover:bg-[#fafbff]",
                      domain.id === selectedDomain?.id && "bg-[#f5f8ff]/60"
                    )}
                  >
                    <td className="px-4 py-3 font-semibold text-[#18181b]">
                      {domain.name}
                    </td>
                    <td className="max-w-[260px] px-4 py-3 text-[#52525b]">
                      {domain.subfields.map((sf) => sf.name).join(" · ")}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {courses.map((tag) => (
                          <a
                            key={tag.courseKey}
                            href={tag.url}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 rounded-md border border-[#e4e4e7] bg-[#f8f9fa] px-2 py-0.5 font-mono text-[10.5px] font-medium text-[#18181b] transition hover:border-[#104bff] hover:text-[#104bff]"
                          >
                            <span>{tag.shortTitle}</span>
                            <ArrowUpRight className="h-3 w-3 opacity-60" />
                          </a>
                        ))}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onJumpToPhase(primaryPhase);
                        }}
                        className="rounded-md bg-[#104bff]/[0.08] px-2.5 py-1 font-mono text-[10.5px] font-semibold text-[#104bff] transition hover:bg-[#104bff] hover:text-white"
                      >
                        {primaryPhase.replace("phase-", "Phase 0")} →
                      </button>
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
