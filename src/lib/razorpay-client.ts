"use client";

import type { BillingSummaryDTO, PaidPlanTier } from "@/lib/billing";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (res: unknown) => void) => void;
    };
  }
}

let scriptPromise: Promise<boolean> | null = null;

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener("error", () => resolve(false));
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

  return scriptPromise;
}

export interface CheckoutLaunchResult {
  ok: boolean;
  cancelled?: boolean;
  billing?: BillingSummaryDTO;
  error?: string;
  code?: string;
}

export async function launchRazorpayCheckout(
  planTier: PaidPlanTier
): Promise<CheckoutLaunchResult> {
  try {
    const orderRes = await fetch("/api/payments/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planTier }),
    });

    const orderData = await orderRes.json().catch(() => ({}));
    if (!orderRes.ok) {
      return {
        ok: false,
        error:
          orderData.error ||
          "Could not start checkout right now. Please try again.",
        code: orderData.code,
      };
    }

    const loaded = await loadRazorpayScript();
    if (!loaded || !window.Razorpay) {
      return {
        ok: false,
        error:
          "Failed to load Razorpay Checkout script. Check your internet connection or ad-blocker and try again.",
      };
    }

    return await new Promise<CheckoutLaunchResult>((resolve) => {
      const RazorpayCtor = window.Razorpay!;
      const rzp = new RazorpayCtor({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency || "INR",
        name: "THI Skills",
        description: `${orderData.planName} — ${orderData.description}`,
        order_id: orderData.orderId,
        prefill: {
          name: orderData.prefill?.name || "",
          email: orderData.prefill?.email || "",
        },
        theme: {
          color: "#104bff",
        },
        modal: {
          ondismiss: () => {
            resolve({ ok: false, cancelled: true });
          },
        },
        handler: async (response: {
          razorpay_order_id?: string;
          razorpay_payment_id?: string;
          razorpay_signature?: string;
        }) => {
          try {
            const verifyRes = await fetch("/api/payments/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                planTier,
              }),
            });
            const verifyData = await verifyRes.json().catch(() => ({}));
            if (!verifyRes.ok) {
              resolve({
                ok: false,
                error:
                  verifyData.error ||
                  "Payment captured, awaiting webhook verification.",
                code: verifyData.code,
              });
              return;
            }
            resolve({
              ok: true,
              billing: verifyData.billing as BillingSummaryDTO,
            });
          } catch (err) {
            resolve({
              ok: false,
              error:
                err instanceof Error
                  ? err.message
                  : "Verification request failed.",
            });
          }
        },
      });

      rzp.on("payment.failed", (failedEvent: unknown) => {
        const desc =
          (
            failedEvent as {
              error?: { description?: string; reason?: string };
            }
          )?.error?.description || "Payment was declined or failed.";
        resolve({ ok: false, error: desc });
      });

      rzp.open();
    });
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Unable to start Razorpay checkout.",
    };
  }
}
