import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getVerifiedUser } from "@/lib/supabase/server";
import { AuthCard } from "@/components/auth/AuthModal";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getVerifiedUser();
  if (user) {
    redirect("/studio");
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#eeeff1] px-4 py-10">
      <div className="mb-4 w-full max-w-[420px]">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#52525b] transition hover:text-[#18181b]"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
          Back to THI Skills
        </Link>
      </div>
      <AuthCard
        standalone
        reason="Sign in or create an account to save your mastery progress, custom Gemini skill blueprints, and AI Copilot threads in Supabase Postgres."
      />
    </main>
  );
}
