"use client";

import { Compass, Briefcase, Terminal, BookOpen, Zap } from "lucide-react";
import type { PurposeDefinition } from "@/lib/types";

export function BrandMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-[9px] bg-[#104bff] text-white shadow-[0_1px_3px_rgba(16,75,255,0.35)] ${className}`}
      aria-hidden="true"
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M12 3L20.5 7.5L12 12L3.5 7.5L12 3Z"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path
          d="M3.5 12L12 16.5L20.5 12"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M3.5 16.5L12 21L20.5 16.5"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.6"
        />
      </svg>
    </span>
  );
}

export function PurposeIcon({
  icon,
  className = "h-4 w-4",
}: {
  icon: PurposeDefinition["icon"];
  className?: string;
}) {
  switch (icon) {
    case "compass":
      return <Compass className={className} strokeWidth={1.7} />;
    case "briefcase":
      return <Briefcase className={className} strokeWidth={1.7} />;
    case "terminal":
      return <Terminal className={className} strokeWidth={1.7} />;
    case "book":
      return <BookOpen className={className} strokeWidth={1.7} />;
    case "zap":
      return <Zap className={className} strokeWidth={1.7} />;
  }
}
