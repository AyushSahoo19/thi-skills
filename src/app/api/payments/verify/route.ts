import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient, getVerifiedUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  activatePaidSubscription,
  getRazorpayRuntimeStatus,
  getUserBillingSummary,
  PLAN_SPECS,
  verifyRazorpayPaymentSignature,
  type PaidPlanTier,
} from "@/lib/billing";
import {
  applyRateLimitHeaders,
  enforceRateLimit,
  rateLimitExceededResponse,
} from "@/lib/rate-limit";

const VerifyPaymentSchema = z.object({
  razorpay_order_id: z.string().trim().min(5),
  razorpay_payment_id: z.string().trim().min(5),
  razorpay_signature: z.string().trim().min(10),
  planTier: z.enum(["pro_monthly", "yearly_career"]).optional(),
});

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const user = await getVerifiedUser(supabase);

    if (!user) {
      return NextResponse.json(
        {
          error: "Authentication required to verify payment.",
          code: "AUTH_REQUIRED",
        },
        { status: 401 }
      );
    }

    const rl = await enforceRateLimit({
      req,
      policy: "mutations",
      userId: user.id,
      supabase,
    });
    if (!rl.allowed) return rateLimitExceededResponse(rl);

    const body = await req.json().catch(() => null);
    const parsed = VerifyPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return applyRateLimitHeaders(
        NextResponse.json(
          {
            error:
              "Missing or invalid fields: razorpay_order_id, razorpay_payment_id, and razorpay_signature are required.",
            code: "INVALID_PAYLOAD",
          },
          { status: 400 }
        ),
        rl
      );
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      parsed.data;

    const isValid = verifyRazorpayPaymentSignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });

    if (!isValid) {
      return applyRateLimitHeaders(
        NextResponse.json(
          {
            verified: false,
            error: "Payment signature verification failed.",
            code: "INVALID_SIGNATURE",
          },
          { status: 400 }
        ),
        rl
      );
    }

    const rzpStatus = getRazorpayRuntimeStatus();
    const admin = createAdminClient();

    if (admin) {
      const { data: orderRow, error: orderErr } = await admin
        .from("payment_orders")
        .select("id, user_id, plan_tier, status")
        .eq("razorpay_order_id", razorpay_order_id)
        .maybeSingle();

      if (!orderErr && orderRow) {
        if (String(orderRow.user_id) !== user.id) {
          return applyRateLimitHeaders(
            NextResponse.json(
              { error: "This order does not belong to the signed-in account." },
              { status: 403 }
            ),
            rl
          );
        }

        const planTier: PaidPlanTier =
          orderRow.plan_tier === "yearly_career"
            ? "yearly_career"
            : "pro_monthly";

        await activatePaidSubscription({
          admin,
          userId: user.id,
          planTier,
          razorpayOrderId: razorpay_order_id,
          razorpayPaymentId: razorpay_payment_id,
          signature: razorpay_signature,
        });

        const billing = await getUserBillingSummary(supabase, user.id);

        return applyRateLimitHeaders(
          NextResponse.json({
            verified: true,
            persisted: true,
            paymentId: razorpay_payment_id,
            orderId: razorpay_order_id,
            billing,
          }),
          rl
        );
      }
    }

    if (rzpStatus.mode === "live") {
      return applyRateLimitHeaders(
        NextResponse.json(
          {
            verified: false,
            error:
              "Live payment verification requires SUPABASE_SERVICE_ROLE_KEY and initialized billing tables.",
            code: "ADMIN_DB_NOT_CONFIGURED",
          },
          { status: 503 }
        ),
        rl
      );
    }

    // Test Mode fallback when signature is cryptographically valid but DB billing migration / service key isn't added yet
    const baseBilling = await getUserBillingSummary(supabase, user.id);
    const testedTier: PaidPlanTier = parsed.data.planTier ?? "pro_monthly";
    const spec = PLAN_SPECS[testedTier];
    const periodEnd = new Date(
      Date.now() + (spec.durationDays ?? 30) * 24 * 60 * 60 * 1000
    ).toISOString();

    return applyRateLimitHeaders(
      NextResponse.json({
        verified: true,
        persisted: false,
        testMode: true,
        paymentId: razorpay_payment_id,
        orderId: razorpay_order_id,
        billing: {
          ...baseBilling,
          planTier: testedTier,
          planName: spec.name,
          status: "active" as const,
          currentPeriodEnd: periodEnd,
          skillMapsLimit: spec.skillMapLimit,
          skillMapsRemaining:
            spec.skillMapLimit === null
              ? null
              : Math.max(0, spec.skillMapLimit - baseBilling.skillMapsUsed),
          limitScope: spec.limitScope,
          canGenerateSkillMap: true,
        },
      }),
      rl
    );
  } catch (err) {
    console.error("[POST /api/payments/verify]", err);
    return NextResponse.json(
      {
        error:
          "Failed to verify payment. If charged, our webhook will sync automatically.",
      },
      { status: 500 }
    );
  }
}
