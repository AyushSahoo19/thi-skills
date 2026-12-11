import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  activatePaidSubscription,
  verifyRazorpayWebhookSignature,
  type PaidPlanTier,
} from "@/lib/billing";

export const dynamic = "force-dynamic";

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        status?: string;
        error_code?: string;
        error_description?: string;
        notes?: Record<string, string>;
      };
    };
    order?: {
      entity?: {
        id?: string;
        notes?: Record<string, string>;
      };
    };
  };
}

export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-razorpay-signature");
    const eventId = req.headers.get("x-razorpay-event-id") || null;

    if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
      return NextResponse.json(
        { error: "Invalid webhook signature" },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    if (!admin) {
      return NextResponse.json(
        { error: "Server billing database not configured" },
        { status: 503 }
      );
    }

    const event = JSON.parse(rawBody) as RazorpayWebhookPayload;
    const eventName = event.event || "";
    const paymentEntity = event.payload?.payment?.entity;
    const orderEntity = event.payload?.order?.entity;

    const razorpayOrderId = paymentEntity?.order_id || orderEntity?.id || null;
    const razorpayPaymentId = paymentEntity?.id || null;

    if (
      (eventName === "payment.captured" || eventName === "order.paid") &&
      razorpayOrderId &&
      razorpayPaymentId
    ) {
      const { data: orderRow } = await admin
        .from("payment_orders")
        .select("user_id, plan_tier")
        .eq("razorpay_order_id", razorpayOrderId)
        .maybeSingle();

      const userId =
        orderRow?.user_id ||
        paymentEntity?.notes?.user_id ||
        orderEntity?.notes?.user_id;
      const rawTier =
        orderRow?.plan_tier ||
        paymentEntity?.notes?.plan_tier ||
        orderEntity?.notes?.plan_tier;

      if (userId) {
        const planTier: PaidPlanTier =
          rawTier === "yearly_career" ? "yearly_career" : "pro_monthly";

        await activatePaidSubscription({
          admin,
          userId: String(userId),
          planTier,
          razorpayOrderId,
          razorpayPaymentId,
          webhookEventId: eventId,
        });
      }

      return NextResponse.json({ received: true, handled: eventName });
    }

    if (eventName === "payment.failed" && razorpayOrderId) {
      await admin
        .from("payment_orders")
        .update({
          status: "failed",
          razorpay_payment_id: razorpayPaymentId,
          webhook_event_id: eventId,
          metadata: {
            error_code: paymentEntity?.error_code ?? null,
            error_description: paymentEntity?.error_description ?? null,
          },
          updated_at: new Date().toISOString(),
        })
        .eq("razorpay_order_id", razorpayOrderId)
        .neq("status", "paid");

      return NextResponse.json({ received: true, handled: eventName });
    }

    return NextResponse.json({ received: true, ignored: eventName });
  } catch (err) {
    console.error("[POST /api/payments/webhook]", err);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
