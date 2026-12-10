"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { BrandMark } from "@/components/ui/BrandMark";
import type { AuthenticatedUserSummary } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export function AuthCard({
  initialMode = "signin",
  reason,
  onSuccess,
  onClose,
  standalone = false,
}: {
  initialMode?: "signin" | "signup";
  reason?: string | null;
  onSuccess?: (user: AuthenticatedUserSummary) => void;
  onClose?: () => void;
  standalone?: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = createClient();

      if (mode === "signin") {
        const { data, error: signInErr } =
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });
        if (signInErr) {
          setError(signInErr.message);
          return;
        }
        if (data.user) {
          const summary: AuthenticatedUserSummary = {
            id: data.user.id,
            email: data.user.email ?? email.trim(),
            displayName:
              (data.user.user_metadata?.display_name as string | undefined) ||
              (data.user.email ?? email.trim()).split("@")[0] ||
              "Learner",
          };
          onSuccess?.(summary);
          router.refresh();
          if (standalone) {
            router.push("/studio");
          }
        }
      } else {
        const origin =
          typeof window !== "undefined" ? window.location.origin : "";
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${origin}/auth/callback?next=/studio`,
            data: {
              display_name:
                displayName.trim() || email.trim().split("@")[0] || "Learner",
            },
          },
        });
        if (signUpErr) {
          setError(signUpErr.message);
          return;
        }

        if (data.session && data.user) {
          const summary: AuthenticatedUserSummary = {
            id: data.user.id,
            email: data.user.email ?? email.trim(),
            displayName:
              displayName.trim() ||
              (data.user.email ?? email.trim()).split("@")[0] ||
              "Learner",
          };
          onSuccess?.(summary);
          router.refresh();
          if (standalone) {
            router.push("/studio");
          }
        } else {
          setConfirmationSent(true);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Authentication failed. Try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative max-h-[92vh] w-full max-w-[420px] overflow-y-auto rounded-[18px] border border-[#e4e4e7] bg-white p-5 shadow-[0_20px_50px_rgba(9,9,11,0.14)] sm:p-6">
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e4e4e7] text-[#71717a] transition hover:bg-[#f4f4f6] hover:text-[#18181b]"
          aria-label="Close sign in dialog"
        >
          <X className="h-4 w-4" strokeWidth={1.8} />
        </button>
      )}

      <div className="flex items-center gap-2.5">
        <BrandMark />
        <div>
          <div className="text-[15px] font-semibold tracking-[-0.02em] text-[#09090b]">
            THI Skills Workspace
          </div>
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#71717a]">
            Supabase Auth · Private Cloud Sync
          </div>
        </div>
      </div>

      {reason && (
        <div className="mt-4 flex items-start gap-2 rounded-[10px] border border-[#104bff]/20 bg-[#f5f8ff] px-3 py-2.5 text-[12px] text-[#1e3a8a]">
          <ShieldCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-[#104bff]"
            strokeWidth={1.8}
          />
          <span>{reason}</span>
        </div>
      )}

      {confirmationSent ? (
        <div className="mt-5 rounded-[12px] border border-[#1f9e68]/25 bg-[#f2fbf7] p-4 text-center">
          <CheckCircle2
            className="mx-auto h-7 w-7 text-[#1f9e68]"
            strokeWidth={1.8}
          />
          <h3 className="mt-2 text-[14px] font-semibold text-[#09090b]">
            Check your inbox to confirm
          </h3>
          <p className="mt-1 text-[12.5px] leading-relaxed text-[#52525b]">
            We sent a verification link to{" "}
            <strong className="font-medium text-[#18181b]">{email}</strong>.
            Click the link to activate your private THI Skills workspace.
          </p>
          <button
            type="button"
            onClick={() => {
              setConfirmationSent(false);
              setMode("signin");
            }}
            className="mt-4 inline-flex h-9 items-center justify-center rounded-[9px] bg-[#104bff] px-4 text-[12.5px] font-medium text-white transition hover:bg-[#0a3ee0]"
          >
            Back to Sign In
          </button>
        </div>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-2 rounded-[10px] border border-[#e6e7ec] bg-[#f6f7f9] p-1">
            {(
              [
                { id: "signin", label: "Sign In" },
                { id: "signup", label: "Create Account" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMode(tab.id);
                  setError(null);
                }}
                className={cn(
                  "h-8 rounded-[7px] text-[12.5px] font-medium transition",
                  mode === tab.id
                    ? "bg-white text-[#09090b] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                    : "text-[#5f5f68] hover:text-[#18181b]"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            {mode === "signup" && (
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-[#3f3f46]">
                  Full Name
                </label>
                <div className="relative">
                  <User
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8c8c96]"
                    strokeWidth={1.7}
                  />
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Ayush Sahoo"
                    className="h-9 w-full rounded-[9px] border border-[#e4e4e7] bg-[#fafafa] pl-9 pr-3 text-[13px] text-[#18181b] placeholder:text-[#a1a1aa] focus:border-[#104bff] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-[11.5px] font-medium text-[#3f3f46]">
                Email Address
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8c8c96]"
                  strokeWidth={1.7}
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="h-9 w-full rounded-[9px] border border-[#e4e4e7] bg-[#fafafa] pl-9 pr-3 text-[13px] text-[#18181b] placeholder:text-[#a1a1aa] focus:border-[#104bff] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11.5px] font-medium text-[#3f3f46]">
                Password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8c8c96]"
                  strokeWidth={1.7}
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="h-9 w-full rounded-[9px] border border-[#e4e4e7] bg-[#fafafa] pl-9 pr-3 text-[13px] text-[#18181b] placeholder:text-[#a1a1aa] focus:border-[#104bff] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-[9px] border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[10px] bg-[#104bff] text-[13px] font-medium text-white shadow-[0_2px_8px_rgba(16,75,255,0.28)] transition hover:bg-[#0a3ee0] disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {mode === "signin"
                  ? "Sign In to Workspace"
                  : "Create Private Workspace"}
              </span>
            </button>
          </form>

          <p className="mt-4 text-center text-[11px] leading-relaxed text-[#71717a]">
            Your topic mastery, study preferences, custom AI roadmaps, and AI
            Copilot threads are isolated per user via PostgreSQL Row-Level
            Security.
          </p>
        </>
      )}
    </div>
  );
}

export function AuthModal({
  open,
  reason,
  onClose,
  onSuccess,
}: {
  open: boolean;
  reason?: string | null;
  onClose: () => void;
  onSuccess: (user: AuthenticatedUserSummary) => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090b]/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <AuthCard
        reason={reason}
        onClose={onClose}
        onSuccess={(user) => {
          onSuccess(user);
          onClose();
        }}
      />
    </div>
  );
}
