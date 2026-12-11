import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const oauthError =
    searchParams.get("error_description") || searchParams.get("error");
  const next = searchParams.get("next") ?? "/studio";
  const safeNext =
    next.startsWith("/") && !next.startsWith("//") ? next : "/studio";

  const forwardedHost = request.headers.get("x-forwarded-host");
  const isLocalEnv = process.env.NODE_ENV === "development";
  const baseOrigin =
    !isLocalEnv && forwardedHost ? `https://${forwardedHost}` : origin;

  if (oauthError) {
    return NextResponse.redirect(
      `${baseOrigin}/login?error=${encodeURIComponent(oauthError)}`
    );
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${baseOrigin}${safeNext}`);
    }
    return NextResponse.redirect(
      `${baseOrigin}/login?error=${encodeURIComponent(error.message)}`
    );
  }

  return NextResponse.redirect(
    `${baseOrigin}/login?error=auth_callback_failed`
  );
}
