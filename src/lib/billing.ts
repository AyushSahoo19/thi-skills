import crypto from "crypto";
import Razorpay from "razorpay";
import type { SupabaseClient } from "@supabase/supabase-js";

export type PlanTier = "free" | "pro_monthly" | "yearly_career";
export type PaidPlanTier = "pro_monthly" | "yearly_career";

export interface PlanSpec {
  id: PlanTier;
  name: string;
  shortName: string;
  priceInr: number;
  amountPaise: number;
  billingCycle: "forever" | "monthly" | "yearly";
  durationDays: number | null;
  skillMapLimit: number | null; // null = unlimited
  limitScope: "lifetime" | "monthly" | "unlimited";
  badge: string;
  description: string;
}

export const PLAN_SPECS: Record<PlanTier, PlanSpec> = {
  free: {
    id: "free",
    name: "Free Starter",
    shortName: "Free",
    priceInr: 0,
    amountPaise: 0,
    billingCycle: "forever",
    durationDays: null,
    skillMapLimit: 10,
    limitScope: "lifetime",
    badge: "FREE",
    description: "Up to 10 custom AI skill map generations",
  },
  pro_monthly: {
    id: "pro_monthly",
    name: "Pro Monthly",
    shortName: "Pro Monthly",
    priceInr: 299,
    amountPaise: 29900,
    billingCycle: "monthly",
    durationDays: 30,
    skillMapLimit: 100,
    limitScope: "monthly",
    badge: "PRO",
    description: "Up to 100 AI skill map generations / month",
  },
  yearly_career: {
    id: "yearly_career",
    name: "Yearly Career Pass",
    shortName: "Yearly Pass",
    priceInr: 2499,
    amountPaise: 249900,
    billingCycle: "yearly",
    durationDays: 365,
    skillMapLimit: null,
    limitScope: "unlimited",
    badge: "YEARLY",
    description: "Unlimited AI skill map generations & Copilot chats",
  },
};

export interface BillingSummaryDTO {
  planTier: PlanTier;
  planName: string;
  status: "active" | "expired" | "cancelled" | "past_due";
  currentPeriodEnd: string | null;
  skillMapsUsed: number;
  skillMapsLimit: number | null; // null = unlimited
  skillMapsRemaining: number | null; // null = unlimited
  limitScope: "lifetime" | "monthly" | "unlimited";
  canGenerateSkillMap: boolean;
  razorpayConfigured: boolean;
  razorpayMode: "test" | "live" | "unconfigured";
  recentOrders: Array<{
    id: string;
    planTier: PaidPlanTier;
    amountInr: number;
    status: string;
    razorpayOrderId: string;
    razorpayPaymentId: string | null;
    paidAt: string | null;
    createdAt: string;
  }>;
}

export function getCurrentMonthPeriodKey(date = new Date()): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function getRazorpayRuntimeStatus(): {
  configured: boolean;
  mode: "test" | "live" | "unconfigured";
  keyId: string | null;
} {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || "";

  if (!keyId || !keySecret) {
    return { configured: false, mode: "unconfigured", keyId: null };
  }

  return {
    configured: true,
    mode: keyId.startsWith("rzp_live_") ? "live" : "test",
    keyId,
  };
}

export function createRazorpayClient(): Razorpay | null {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) return null;

  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });
}

/**
 * Verifies Razorpay Checkout callback signature using timing-safe HMAC-SHA256.
 * Spec: HMAC_SHA256(razorpay_order_id + "|" + razorpay_payment_id, RAZORPAY_KEY_SECRET)
 */
export function verifyRazorpayPaymentSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keySecret) return false;

  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${params.orderId}|${params.paymentId}`)
    .digest("hex");

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(params.signature.trim(), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Verifies Razorpay Webhook signature (`x-razorpay-signature`) using HMAC-SHA256
 * against the raw request body.
 */
export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!webhookSecret || !signatureHeader) return false;

  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signatureHeader.trim(), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function resolveEffectivePlan(sub: {
  plan_tier?: string | null;
  status?: string | null;
  current_period_end?: string | null;
} | null): {
  planTier: PlanTier;
  status: "active" | "expired" | "cancelled" | "past_due";
  currentPeriodEnd: string | null;
} {
  if (!sub) {
    return { planTier: "free", status: "active", currentPeriodEnd: null };
  }

  const tier =
    sub.plan_tier === "pro_monthly" || sub.plan_tier === "yearly_career"
      ? sub.plan_tier
      : "free";
  const periodEnd = sub.current_period_end ?? null;

  if (tier !== "free" && periodEnd) {
    const expired = new Date(periodEnd).getTime() <= Date.now();
    if (expired) {
      return {
        planTier: "free",
        status: "expired",
        currentPeriodEnd: periodEnd,
      };
    }
  }

  if (sub.status !== "active" && tier !== "free") {
    return {
      planTier: "free",
      status:
        sub.status === "cancelled" || sub.status === "past_due"
          ? sub.status
          : "expired",
      currentPeriodEnd: periodEnd,
    };
  }

  return {
    planTier: tier,
    status: "active",
    currentPeriodEnd: periodEnd,
  };
}

/**
 * Loads the authenticated user's live subscription tier, quota consumption, and
 * recent Razorpay orders. Gracefully falls back to Free tier + counting custom
 * blueprints if the billing SQL migration hasn't been applied yet.
 */
export async function getUserBillingSummary(
  supabase: SupabaseClient,
  userId: string
): Promise<BillingSummaryDTO> {
  const rzp = getRazorpayRuntimeStatus();
  const monthKey = getCurrentMonthPeriodKey();

  const [subRes, quotasRes, ordersRes, customCountRes] = await Promise.all([
    supabase
      .from("user_subscriptions")
      .select("plan_tier, status, current_period_end")
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("usage_quotas")
      .select("period_key, skill_maps_generated")
      .eq("user_id", userId)
      .in("period_key", ["lifetime", monthKey]),
    supabase
      .from("payment_orders")
      .select(
        "id, plan_tier, amount_paise, status, razorpay_order_id, razorpay_payment_id, paid_at, created_at"
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(8),
    supabase
      .from("skill_blueprints")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("is_custom", true),
  ]);

  const effective = resolveEffectivePlan(subRes.error ? null : subRes.data);
  const spec = PLAN_SPECS[effective.planTier];

  const fallbackCount = customCountRes.count ?? 0;
  let lifetimeUsed = fallbackCount;
  let monthlyUsed = 0;

  if (!quotasRes.error && Array.isArray(quotasRes.data)) {
    const lifetimeRow = quotasRes.data.find((q) => q.period_key === "lifetime");
    const monthRow = quotasRes.data.find((q) => q.period_key === monthKey);
    lifetimeUsed = Math.max(
      fallbackCount,
      Number(lifetimeRow?.skill_maps_generated ?? 0)
    );
    monthlyUsed = Number(monthRow?.skill_maps_generated ?? 0);
  }

  const usedForCurrentPlan =
    spec.limitScope === "monthly" ? monthlyUsed : lifetimeUsed;
  const remaining =
    spec.skillMapLimit === null
      ? null
      : Math.max(0, spec.skillMapLimit - usedForCurrentPlan);

  const recentOrders =
    !ordersRes.error && Array.isArray(ordersRes.data)
      ? ordersRes.data.map((o) => ({
          id: String(o.id),
          planTier:
            o.plan_tier === "yearly_career"
              ? ("yearly_career" as const)
              : ("pro_monthly" as const),
          amountInr: Math.round(Number(o.amount_paise ?? 0) / 100),
          status: String(o.status ?? "created"),
          razorpayOrderId: String(o.razorpay_order_id ?? ""),
          razorpayPaymentId: o.razorpay_payment_id
            ? String(o.razorpay_payment_id)
            : null,
          paidAt: o.paid_at ? String(o.paid_at) : null,
          createdAt: String(o.created_at),
        }))
      : [];

  return {
    planTier: effective.planTier,
    planName: spec.name,
    status: effective.status,
    currentPeriodEnd: effective.currentPeriodEnd,
    skillMapsUsed: usedForCurrentPlan,
    skillMapsLimit: spec.skillMapLimit,
    skillMapsRemaining: remaining,
    limitScope: spec.limitScope,
    canGenerateSkillMap: remaining === null || remaining > 0,
    razorpayConfigured: rzp.configured,
    razorpayMode: rzp.mode,
    recentOrders,
  };
}

/**
 * Increments both `lifetime` and current `YYYY-MM` usage quota rows after a
 * successful custom AI skill map generation.
 */
export async function recordSkillMapGenerationUsage(
  client: SupabaseClient,
  userId: string
): Promise<void> {
  const keys = ["lifetime", getCurrentMonthPeriodKey()];
  const nowIso = new Date().toISOString();

  for (const periodKey of keys) {
    try {
      const { data: existing, error: selErr } = await client
        .from("usage_quotas")
        .select("id, skill_maps_generated")
        .eq("user_id", userId)
        .eq("period_key", periodKey)
        .maybeSingle();

      if (selErr) {
        // Table not migrated yet — skip cleanly without breaking generation
        return;
      }

      if (existing) {
        await client
          .from("usage_quotas")
          .update({
            skill_maps_generated: Number(existing.skill_maps_generated ?? 0) + 1,
            updated_at: nowIso,
          })
          .eq("id", existing.id);
      } else {
        await client.from("usage_quotas").insert({
          user_id: userId,
          period_key: periodKey,
          skill_maps_generated: 1,
          ai_chat_turns: 0,
          created_at: nowIso,
          updated_at: nowIso,
        });
      }
    } catch {
      // Non-fatal if migration hasn't been run yet
    }
  }
}

/**
 * Activates or extends a user's paid subscription using the server-only
 * `service_role` Supabase admin client. Idempotent across both client verify
 * and Razorpay webhook deliveries.
 */
export async function activatePaidSubscription(params: {
  admin: SupabaseClient;
  userId: string;
  planTier: PaidPlanTier;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  signature?: string | null;
  webhookEventId?: string | null;
}): Promise<{ currentPeriodEnd: string }> {
  const { admin, userId, planTier, razorpayOrderId, razorpayPaymentId } = params;
  const spec = PLAN_SPECS[planTier];
  const now = new Date();
  const nowIso = now.toISOString();

  // Check if this order was already marked paid so duplicate verify + webhook calls are idempotent
  const { data: existingOrder } = await admin
    .from("payment_orders")
    .select("id, status")
    .eq("razorpay_order_id", razorpayOrderId)
    .maybeSingle();

  const alreadyPaid = existingOrder?.status === "paid";

  await admin
    .from("payment_orders")
    .update({
      status: "paid",
      razorpay_payment_id: razorpayPaymentId,
      ...(params.signature ? { razorpay_signature: params.signature } : {}),
      ...(params.webhookEventId
        ? { webhook_event_id: params.webhookEventId }
        : {}),
      paid_at: nowIso,
      updated_at: nowIso,
    })
    .eq("razorpay_order_id", razorpayOrderId);

  const { data: existingSub } = await admin
    .from("user_subscriptions")
    .select("current_period_end, plan_tier, status, last_order_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (
    alreadyPaid &&
    existingSub?.last_order_id === razorpayOrderId &&
    existingSub.current_period_end
  ) {
    return { currentPeriodEnd: String(existingSub.current_period_end) };
  }

  // Extend from remaining active period if renewing same/higher plan, else from now
  let baseDate = now;
  if (
    existingSub?.status === "active" &&
    existingSub.current_period_end &&
    new Date(existingSub.current_period_end).getTime() > now.getTime()
  ) {
    baseDate = new Date(existingSub.current_period_end);
  }

  const periodEnd = new Date(
    baseDate.getTime() + (spec.durationDays ?? 30) * 24 * 60 * 60 * 1000
  );
  const periodEndIso = periodEnd.toISOString();

  await admin.from("user_subscriptions").upsert(
    {
      user_id: userId,
      plan_tier: planTier,
      status: "active",
      provider: "razorpay",
      current_period_start: nowIso,
      current_period_end: periodEndIso,
      last_payment_id: razorpayPaymentId,
      last_order_id: razorpayOrderId,
      updated_at: nowIso,
    },
    { onConflict: "user_id" }
  );

  return { currentPeriodEnd: periodEndIso };
}
