import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient, getVerifiedUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  createRazorpayClient,
  getRazorpayRuntimeStatus,
  PLAN_SPECS,
  type PaidPlanTier,
} from "@/lib/billing";
import {
  applyRateLimitHeaders,
  enforceRateLimit,
  rateLimitExceededResponse,
} from "@/lib/rate-limit";

const CreateOrderSchema = z
  .object({
    planTier: z.enum(["pro_monthly", "yearly_career"]).optional(),
    amount: z.number().int().optional(),
    currency: z.string().trim().min(3).max(3).optional().default("INR"),
    receipt: z.string().trim().max(40).optional(),
  })
  .refine((val) => Boolean(val.planTier) || typeof val.amount === "number", {
    message: "Provide a valid planTier or amount in paise.",
  });

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const user = await getVerifiedUser(supabase);

    if (!user) {
      return NextResponse.json(
        {
          error: "Please sign in to upgrade your THI Skills workspace.",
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
    const parsed = CreateOrderSchema.safeParse(body);
    if (!parsed.success) {
      return applyRateLimitHeaders(
        NextResponse.json(
          {
            error:
              "Select a valid paid plan (Pro Monthly or Yearly Career Pass) or provide an amount in paise.",
          },
          { status: 400 }
        ),
        rl
      );
    }

    const planTier: PaidPlanTier =
      parsed.data.planTier ??
      (parsed.data.amount && parsed.data.amount >= PLAN_SPECS.yearly_career.amountPaise
        ? "yearly_career"
        : "pro_monthly");
    const plan = PLAN_SPECS[planTier];
    const amountPaise = parsed.data.planTier
      ? plan.amountPaise
      : Number(parsed.data.amount ?? 0);
    const currency = (parsed.data.currency || "INR").toUpperCase();

    if (!Number.isInteger(amountPaise) || amountPaise < 100) {
      return applyRateLimitHeaders(
        NextResponse.json(
          { error: "Minimum order amount is 100 paise (₹1.00)." },
          { status: 400 }
        ),
        rl
      );
    }

    const rzpStatus = getRazorpayRuntimeStatus();
    const razorpay = createRazorpayClient();
    if (!razorpay || !rzpStatus.keyId) {
      return applyRateLimitHeaders(
        NextResponse.json(
          {
            error:
              "Razorpay Checkout is not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in environment variables.",
            code: "RAZORPAY_NOT_CONFIGURED",
          },
          { status: 503 }
        ),
        rl
      );
    }

    const shortUid = user.id.replace(/-/g, "").slice(0, 10);
    const receipt = (
      parsed.data.receipt || `thi_${shortUid}_${Date.now()}`
    ).slice(0, 40);

    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency,
      receipt,
      notes: {
        user_id: user.id,
        user_email: user.email,
        plan_tier: planTier,
        platform: "thi-skills.com",
      },
    });

    // Persist order to Supabase when service-role admin client & billing tables are ready.
    // In Live Mode, DB persistence is strictly required; in Test Mode, checkout still works immediately.
    const admin = createAdminClient();
    let persisted = false;

    if (admin) {
      const { error: insertErr } = await admin.from("payment_orders").insert({
        user_id: user.id,
        plan_tier: planTier,
        amount_paise: amountPaise,
        currency,
        status: "created",
        provider: "razorpay",
        razorpay_order_id: order.id,
        receipt,
        metadata: {
          mode: rzpStatus.mode,
          plan_name: plan.name,
        },
      });

      if (!insertErr) {
        persisted = true;
      } else if (rzpStatus.mode === "live") {
        console.error("[POST /api/payments/create-order] DB insert failed:", insertErr);
        return applyRateLimitHeaders(
          NextResponse.json(
            {
              error:
                "Payment tables are not initialized in Supabase yet. Run the Phase A billing SQL migration first.",
              code: "BILLING_MIGRATION_PENDING",
            },
            { status: 503 }
          ),
          rl
        );
      }
    } else if (rzpStatus.mode === "live") {
      return applyRateLimitHeaders(
        NextResponse.json(
          {
            error:
              "Live billing requires SUPABASE_SERVICE_ROLE_KEY in server environment variables.",
            code: "ADMIN_DB_NOT_CONFIGURED",
          },
          { status: 503 }
        ),
        rl
      );
    }

    return applyRateLimitHeaders(
      NextResponse.json({
        order_id: order.id,
        orderId: order.id,
        amount: Number(order.amount),
        currency: String(order.currency || currency),
        keyId:
          process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() || rzpStatus.keyId,
        mode: rzpStatus.mode,
        persisted,
        planTier,
        planName: plan.name,
        description: plan.description,
        prefill: {
          name: user.displayName,
          email: user.email,
        },
      }),
      rl
    );
  } catch (err) {
    console.error("[POST /api/payments/create-order]", err);
    return NextResponse.json(
      { error: "Unable to initialize Razorpay order. Please try again." },
      { status: 500 }
    );
  }
}
