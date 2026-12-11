import { NextResponse } from "next/server";
import { createClient, getVerifiedUser } from "@/lib/supabase/server";
import {
  getRazorpayRuntimeStatus,
  getUserBillingSummary,
  PLAN_SPECS,
} from "@/lib/billing";
import {
  applyRateLimitHeaders,
  enforceRateLimit,
  rateLimitExceededResponse,
} from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const supabase = await createClient();
    const user = await getVerifiedUser(supabase);

    const rl = await enforceRateLimit({
      req,
      policy: "read-api",
      userId: user?.id,
      supabase,
    });
    if (!rl.allowed) return rateLimitExceededResponse(rl);

    if (!user) {
      const rzp = getRazorpayRuntimeStatus();
      return applyRateLimitHeaders(
        NextResponse.json({
          authenticated: false,
          billing: null,
          plans: PLAN_SPECS,
          razorpayConfigured: rzp.configured,
          razorpayMode: rzp.mode,
        }),
        rl
      );
    }

    const billing = await getUserBillingSummary(supabase, user.id);

    return applyRateLimitHeaders(
      NextResponse.json({
        authenticated: true,
        billing,
        plans: PLAN_SPECS,
      }),
      rl
    );
  } catch (err) {
    console.error("[GET /api/billing/status]", err);
    return NextResponse.json(
      { error: "Failed to load billing status" },
      { status: 500 }
    );
  }
}
