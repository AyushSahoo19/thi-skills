import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export interface AuthenticatedUserSummary {
  id: string;
  email: string;
  displayName: string;
}

export async function createClient() {
  const cookieStore = await cookies();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"
    );
  }

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Called from a Server Component where setting cookies is disallowed.
          // Middleware refreshes sessions on every request.
        }
      },
    },
  });
}

/**
 * Verifies the user's JWT signature via `auth.getClaims()` (never trusting
 * unverified `getSession()` on the server) and returns a safe user summary.
 */
export async function getVerifiedUser(
  supabaseClient?: Awaited<ReturnType<typeof createClient>>
): Promise<AuthenticatedUserSummary | null> {
  const supabase = supabaseClient ?? (await createClient());
  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();

  if (claimsError || !claimsData?.claims?.sub) {
    return null;
  }

  const claims = claimsData.claims as Record<string, unknown>;
  const email = typeof claims.email === "string" ? claims.email : "";
  const userMeta =
    claims.user_metadata && typeof claims.user_metadata === "object"
      ? (claims.user_metadata as Record<string, unknown>)
      : {};
  const rawName =
    (typeof userMeta.display_name === "string" && userMeta.display_name.trim()) ||
    (typeof userMeta.full_name === "string" && userMeta.full_name.trim()) ||
    (typeof userMeta.name === "string" && userMeta.name.trim()) ||
    "";
  const displayName = rawName || email.split("@")[0] || "Learner";

  return {
    id: String(claims.sub),
    email,
    displayName,
  };
}
