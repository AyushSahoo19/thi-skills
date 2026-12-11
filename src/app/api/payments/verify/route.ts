import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient, getVerifiedUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  activatePaidSubscription,
  getUserBillingSummary,
  verifyRazorpayPaymentSignature,
  type PaidPlanTier,
} from "@/lib/billing";
import {
  applyRateLimitHeaders,
  enforceRateLimit,
  rateLimitExceededResponse,
} from "@/lib/rate-limit";

const VerifyPaymentSchema = z.object({
  razorpay_order_id: z.string().min(5),
  razorpay_payment_id: z.string().min(5),
  razorpay_signature: z.string().min(10),
});

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const user = await getVerifiedUser(supabase);

    if (!user) {
      return NextResponse.json(
        { error: "Authentication required to verify payment.", code: "AUTH_REQUIRED" },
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
          { error: "Invalid payment verification payload." },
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
            error: "Payment signature verification failed.",
            code: "INVALID_SIGNATURE",
          },
          { status: 400 }
        ),
        rl
      );
    }

    const admin = createAdminClient();
    if (!admin) {
      return applyRateLimitHeaders(
        NextResponse.json(
          {
            error: "Server billing credentials are not configured.",
            code: "ADMIN_DB_NOT_CONFIGURED",
          },
          { status: 503 }
        ),
        rl
      );
    }

    const { data: orderRow, error: orderErr } = await admin
      .from("payment_orders")
      .select("id, user_id, plan_tier, status")
      .eq("razorpay_order_id", razorpay_order_id)
      .maybeSingle();

    if (orderErr || !orderRow) {
      return applyRateLimitHeaders(
        NextResponse.json(
          { error: "Order record not found for verification." },
          { status: 404 }
        ),
        rl
      );
    }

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
      orderRow.plan_tier === "yearly_career" ? "yearly_career" : "pro_monthly";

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
        billing,
      }),
      rl
    );
  } catch (err) {
    console.error("[POST /api/payments/verify]", err);
    return NextResponse.json(
      { error: "Failed to verify payment. If charged, our webhook will sync automatically." },
      { status: 500 }
    );
  }
}
