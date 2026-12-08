"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  Send,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import type {
  ChatMessageDTO,
  SkillBlueprintDTO,
  SkillSummaryDTO,
} from "@/lib/types";
import { cn } from "@/lib/utils";

function renderFormattedText(text: string) {
  const lines = text.split("\n");
  return lines.map((line, lineIdx) => {
    const parts = line.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`)/g);
    return (
      <div
        key={lineIdx}
        className={line.trim() === "" ? "h-2" : "leading-relaxed"}
      >
        {parts.map((part, i) => {
          if (part.startsWith("**") && part.endsWith("**")) {
            return (
              <strong key={i} className="font-semibold text-[#18181b]">
                {part.slice(2, -2)}
              </strong>
            );
          }
          if (
            part.startsWith("*") &&
            part.endsWith("*") &&
            part.length > 2
          ) {
            return (
              <em key={i} className="italic text-[#3f3f46]">
                {part.slice(1, -1)}
              </em>
            );
          }
          if (part.startsWith("`") && part.endsWith("`")) {
            return (
              <code
                key={i}
                className="rounded bg-[#f1f2f5] px-1.5 py-0.5 font-mono text-[11.5px] text-[#104bff]"
              >
                {part.slice(1, -1)}
              </code>
            );
          }
          return <span key={i}>{part}</span>;
        })}
      </div>
    );
  });
}

export function AiCopilotPanel({
  blueprint,
  initialDraftPrompt,
  onClearDraftPrompt,
  onSyncFromChat,
  variant = "full",
  onCloseDrawer,
}: {
  blueprint: SkillBlueprintDTO;
  initialDraftPrompt?: string | null;
  onClearDraftPrompt?: () => void;
  onSyncFromChat: (payload: {
    blueprint: SkillBlueprintDTO | null;
    skills: SkillSummaryDTO[];
    switchedToBlueprintId: string | null;
  }) => void;
  variant?: "full" | "drawer";
  onCloseDrawer?: () => void;
}) {
  const [messages, setMessages] = useState<ChatMessageDTO[]>(
    blueprint.chatMessages
  );
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMessages(blueprint.chatMessages);
  }, [blueprint.id, blueprint.chatMessages]);

  useEffect(() => {
    if (initialDraftPrompt) {
      setInput(initialDraftPrompt);
      onClearDraftPrompt?.();
    }
  }, [initialDraftPrompt, onClearDraftPrompt]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  const starterPrompts = [
    `Compare Coursera, Udemy, and YouTube courses for ${blueprint.title} and highlight any syllabus gaps.`,
    `Why must I follow this exact phase sequence? Explain Phase 1 vs Phase 2.`,
    `Switch my learning purpose to Hands-On Builder and re-rank the courses.`,
    `Generate a complete skill roadmap for Rust Systems Engineering.`,
  ];

  async function sendMessage(override?: string) {
    const text = (override ?? input).trim();
    if (!text || isSending) return;

    const optimisticUser: ChatMessageDTO = {
      id: `temp-${Date.now()}`,
      blueprintId: blueprint.id,
      role: "USER",
      content: text,
      actions: null,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimisticUser]);
    setInput("");
    setIsSending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          blueprintId: blueprint.id,
          message: text,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(
          errData.error ||
            "Unable to reach the advisor endpoint right now. Please try again."
        );
      }
      const data = await res.json();

      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticUser.id),
        data.userMessage,
        data.assistantMessage,
      ]);

      if (!data.guestMode) {
        onSyncFromChat({
          blueprint: data.blueprint,
          skills: data.skills,
          switchedToBlueprintId: data.switchedToBlueprintId,
        });
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          blueprintId: blueprint.id,
          role: "ASSISTANT",
          content:
            err instanceof Error
              ? err.message
              : "Unable to reach the advisor endpoint right now. Please try again.",
          actions: null,
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsSending(false);
    }
  }

  async function clearHistory() {
    await fetch(`/api/chat?blueprintId=${encodeURIComponent(blueprint.id)}`, {
      method: "DELETE",
    });
    setMessages([]);
  }

  return (
    <div
      className={cn(
        "flex flex-col bg-white",
        variant === "full"
          ? "atlas-card h-[calc(100vh-210px)] min-h-[540px]"
          : "h-full"
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-[#eceef2] px-5 py-3.5">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6a4cf5]">
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.8} />
            GROUNDED AI LEARNING COPILOT
          </div>
          <h3 className="mt-0.5 text-[15px] font-semibold tracking-[-0.02em] text-[#18181b]">
            {blueprint.title} Advisor
          </h3>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={clearHistory}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e4e4e7] text-[#71717a] transition hover:bg-[#fbebe8] hover:text-[#c2372b]"
            title="Clear chat history"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.7} />
          </button>
          {variant === "drawer" && onCloseDrawer && (
            <button
              type="button"
              onClick={onCloseDrawer}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e4e4e7] text-[#52525b] transition hover:bg-[#f4f4f6]"
              aria-label="Close AI Copilot drawer"
            >
              <X className="h-4 w-4" strokeWidth={1.8} />
            </button>
          )}
        </div>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {messages.length === 0 && (
          <div className="rounded-[12px] border border-dashed border-[#d4d4d8] bg-[#fafafa] p-4 text-[12.5px] text-[#5f5f68]">
            Ask anything about your{" "}
            <strong className="font-semibold text-[#18181b]">
              {blueprint.title}
            </strong>{" "}
            syllabus, course comparisons, phase order, or type a command to
            switch purpose, mark a phase complete, or generate a new skill
            roadmap.
          </div>
        )}

        {messages.map((msg) => {
          const isUser = msg.role === "USER";
          const hasActions =
            msg.actions &&
            (msg.actions.switchedPurpose ||
              (msg.actions.completedModules &&
                msg.actions.completedModules.length > 0) ||
              msg.actions.addedResource ||
              msg.actions.generatedSkill);

          return (
            <div
              key={msg.id}
              className={cn(
                "flex flex-col",
                isUser ? "items-end" : "items-start"
              )}
            >
              <div
                className={cn(
                  "max-w-[90%] rounded-[14px] px-4 py-3 text-[13px]",
                  isUser
                    ? "bg-[#18181b] text-white"
                    : "border border-[#eceef2] bg-[#f8f9fb] text-[#27272a]"
                )}
              >
                {isUser ? (
                  <p className="leading-relaxed">{msg.content}</p>
                ) : (
                  <div className="space-y-0.5">
                    {renderFormattedText(msg.content)}
                  </div>
                )}

                {hasActions && msg.actions && (
                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#e4e4e7] pt-2.5">
                    {msg.actions.switchedPurpose && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#104bff]/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-[#104bff]">
                        <CheckCircle2 className="h-3 w-3" />
                        Purpose → {msg.actions.switchedPurpose}
                      </span>
                    )}
                    {msg.actions.completedModules &&
                      msg.actions.completedModules.length > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#1f9e68]/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-[#16794a]">
                          <CheckCircle2 className="h-3 w-3" />
                          Marked {msg.actions.completedModules.length} modules
                          done
                        </span>
                      )}
                    {msg.actions.addedResource && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#6a4cf5]/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-[#6a4cf5]">
                        <CheckCircle2 className="h-3 w-3" />
                        Saved {msg.actions.addedResource.category}:{" "}
                        {msg.actions.addedResource.title}
                      </span>
                    )}
                    {msg.actions.generatedSkill && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#104bff] px-2.5 py-0.5 font-mono text-[10px] font-medium text-white">
                        <Wand2 className="h-3 w-3" />
                        Created Skill Atlas: {msg.actions.generatedSkill.title}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {isSending && (
          <div className="flex items-center gap-2 text-[12px] text-[#71717a]">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#104bff]" />
            Synthesizing grounded guidance…
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick Prompt Chips */}
      <div className="border-t border-[#f0f0f3] bg-[#fafafa] px-4 py-2.5">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {starterPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => sendMessage(prompt)}
              disabled={isSending}
              className="shrink-0 rounded-full border border-[#e4e4e7] bg-white px-3 py-1 text-[11.5px] text-[#3f3f46] transition hover:border-[#104bff] hover:text-[#104bff] disabled:opacity-50"
            >
              {prompt.length > 52 ? `${prompt.slice(0, 52)}…` : prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="flex items-center gap-2 border-t border-[#eceef2] p-3.5"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about courses, syllabus order, or command the AI (e.g. 'mark Phase 1 complete')…"
          className="h-10 flex-1 rounded-[10px] border border-[#e4e4e7] bg-[#f8f9fa] px-3.5 text-[13px] text-[#18181b] placeholder:text-[#8c8c96] focus:border-[#104bff] focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          disabled={isSending || !input.trim()}
          className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-[#104bff] px-4 text-[12.5px] font-medium text-white shadow-[0_1px_4px_rgba(16,75,255,0.28)] transition hover:bg-[#0a3ee0] disabled:opacity-45"
        >
          <Send className="h-3.5 w-3.5" strokeWidth={1.8} />
          Send
        </button>
      </form>
    </div>
  );
}
