"use client";

import { CalendarClock, Clock, ShieldCheck } from "lucide-react";
import { getPurposeMeta } from "@/lib/recommendation-engine";
import {
  TONE_CLASSES,
  type AccentTone,
  type SkillBlueprintDTO,
} from "@/lib/types";
import { cn } from "@/lib/utils";

const HOUR_OPTIONS = [1.5, 2, 3, 4];

export function GuidanceSection({
  blueprint,
  onChangeDailyHours,
}: {
  blueprint: SkillBlueprintDTO;
  onChangeDailyHours: (hours: number) => Promise<void>;
}) {
  const purposeMeta = getPurposeMeta(blueprint.selectedPurpose);
  const dailyHours = blueprint.dailyHours || 3;

  // Build clean SVG Donut geometry
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let cumulativePct = 0;

  const slices = blueprint.dailyRoutine.map((slice) => {
    const startPct = cumulativePct;
    cumulativePct += slice.pct;
    const strokeLength = (slice.pct / 100) * circumference;
    const strokeOffset = -((startPct / 100) * circumference);
    const minutes = Math.round((slice.pct / 100) * dailyHours * 60);
    const tone = TONE_CLASSES[slice.color as AccentTone] ?? TONE_CLASSES.cobalt;
    return {
      ...slice,
      strokeLength,
      strokeOffset,
      minutes,
      hex: tone.hex,
    };
  });

  return (
    <div className="space-y-6">
      {/* 2-Column Balanced Guidance Grid */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left (7 cols): First 30-Day Phased Launch Schedule */}
        <section className="atlas-card overflow-hidden xl:col-span-7">
          <div className="flex items-center justify-between border-b border-[#eceef2] px-5 py-4">
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#104bff]">
                <CalendarClock className="h-3.5 w-3.5" strokeWidth={1.7} />
                MONTH ONE BLUEPRINT
              </div>
              <h3 className="mt-0.5 text-[16px] font-semibold tracking-[-0.02em] text-[#18181b]">
                First 30-Day Phased Launch Schedule
              </h3>
            </div>
            <span className="rounded-full bg-[#f4f4f6] px-2.5 py-0.5 font-mono text-[10.5px] text-[#52525b]">
              5-day sprints
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-[#eceef2] bg-[#f8f9fa] font-mono text-[10px] uppercase tracking-wider text-[#71717a]">
                  <th className="px-4 py-3 font-medium">Period</th>
                  <th className="px-4 py-3 font-medium">
                    Primary Track / Course
                  </th>
                  <th className="px-4 py-3 font-medium">
                    Parallel Reading &amp; Visual Lab
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f0f3]">
                {blueprint.schedule30Days.map((block) => (
                  <tr key={block.period} className="hover:bg-[#fafbff]">
                    <td className="whitespace-nowrap px-4 py-3.5 align-top font-mono text-[11.5px] font-semibold text-[#104bff]">
                      {block.period}
                    </td>
                    <td className="px-4 py-3.5 align-top font-medium text-[#18181b]">
                      {block.primary}
                    </td>
                    <td className="px-4 py-3.5 align-top text-[#52525b]">
                      {block.parallel}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right (5 cols): Interactive Daily Study Routine Donut */}
        <section className="atlas-card flex flex-col justify-between p-5 xl:col-span-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f0f0f3] pb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#6a4cf5]">
                  <Clock className="h-3.5 w-3.5" strokeWidth={1.7} />
                  DAILY TIME ALLOCATION
                </div>
                <h3 className="mt-0.5 text-[16px] font-semibold tracking-[-0.02em] text-[#18181b]">
                  Balanced Study Routine
                </h3>
              </div>

              <div className="segmented-track inline-flex items-center">
                {HOUR_OPTIONS.map((hrs) => (
                  <button
                    key={hrs}
                    type="button"
                    onClick={() => onChangeDailyHours(hrs)}
                    className={cn(
                      "px-2.5 py-1 font-mono text-[11px] font-medium transition",
                      dailyHours === hrs
                        ? "segmented-pill-active"
                        : "text-[#5f5f68] hover:text-[#18181b]"
                    )}
                  >
                    {hrs}h
                  </button>
                ))}
              </div>
            </div>

            {/* SVG Donut + Center Readout */}
            <div className="my-5 flex flex-col items-center gap-5 sm:flex-row">
              <div className="relative h-40 w-40 shrink-0">
                <svg
                  viewBox="0 0 160 160"
                  className="h-full w-full -rotate-90"
                  aria-label="Daily study allocation donut chart"
                >
                  <circle
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="none"
                    stroke="#f1f2f5"
                    strokeWidth="18"
                  />
                  {slices.map((s) => (
                    <circle
                      key={s.id}
                      cx="80"
                      cy="80"
                      r={radius}
                      fill="none"
                      stroke={s.hex}
                      strokeWidth="18"
                      strokeDasharray={`${Math.max(0, s.strokeLength - 2)} ${circumference}`}
                      strokeDashoffset={s.strokeOffset}
                      strokeLinecap="butt"
                    />
                  ))}
                </svg>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-mono text-[22px] font-bold tracking-tight text-[#18181b]">
                    {dailyHours}h
                  </span>
                  <span className="font-mono text-[9.5px] uppercase tracking-wider text-[#71717a]">
                    Per Day
                  </span>
                </div>
              </div>

              <div className="w-full space-y-2.5">
                {slices.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-start justify-between gap-2 text-[12px]"
                  >
                    <div className="flex items-start gap-2">
                      <span
                        className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: s.hex }}
                      />
                      <div>
                        <div className="font-medium text-[#18181b]">
                          {s.label}
                        </div>
                        <div className="text-[11px] text-[#71717a]">
                          {s.note}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[11.5px] font-semibold text-[#18181b]">
                      {s.minutes}m
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-[10px] border border-[#104bff]/15 bg-[#104bff]/[0.04] p-3 text-[12px] leading-relaxed text-[#3f3f46]">
            <strong className="font-semibold text-[#104bff]">
              {purposeMeta.shortLabel} Tip:
            </strong>{" "}
            {purposeMeta.routineTip}
          </div>
        </section>
      </div>

      {/* Sequence Guardrails & Mastery Protocols */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#5f5f68]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#1f9e68]" strokeWidth={1.8} />
            SEQUENCE GUARDRAILS &amp; MASTERY PROTOCOL
          </div>
          <span className="font-mono text-[11px] text-[#71717a]">
            Principles that prevent fragmented learning
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
          {blueprint.guardrails.map((rule) => (
            <div key={rule.tag} className="atlas-card p-4">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#104bff]">
                {rule.tag}
              </span>
              <h4 className="mt-1.5 text-[14.5px] font-semibold tracking-[-0.015em] text-[#18181b]">
                {rule.title}
              </h4>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#52525b]">
                {rule.body}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
