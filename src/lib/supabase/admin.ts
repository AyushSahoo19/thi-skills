import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Server-only Supabase admin client (bypasses RLS via secret/service-role key).
 * Used strictly by server-verified payment verification and Razorpay webhooks
 * to write `payment_orders` and `user_subscriptions`.
 *
 * Returns `null` cleanly if SUPABASE_SERVICE_ROLE_KEY / SUPABASE_SECRET_KEY
 * has not been configured yet so the app degrades safely.
 */
export function createAdminClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.SUPABASE_SECRET_KEY?.trim();

  if (!url || !serviceKey) {
    return null;
  }

  return createSupabaseClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
