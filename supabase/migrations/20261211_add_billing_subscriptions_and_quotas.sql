-- Phase A: Monetization, Subscriptions, Payment Orders & Usage Quotas
-- Run in Supabase SQL Editor:
-- https://supabase.com/dashboard/project/yrrznckgtyjfoenvjnfn/sql/new
-- Follows Supabase Postgres Best Practices: snake_case, timestamptz, explicit FK indexes,
-- RLS enabled with cached (select auth.uid()), and service_role-only billing mutations.

CREATE TABLE IF NOT EXISTS public.user_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_tier text NOT NULL DEFAULT 'free'
    CHECK (plan_tier IN ('free', 'pro_monthly', 'yearly_career')),
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'expired', 'cancelled', 'past_due')),
  provider text NOT NULL DEFAULT 'razorpay',
  current_period_start timestamptz NOT NULL DEFAULT now(),
  current_period_end timestamptz,
  last_payment_id text,
  last_order_id text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS user_subscriptions_user_id_idx
  ON public.user_subscriptions (user_id);

CREATE INDEX IF NOT EXISTS user_subscriptions_tier_status_idx
  ON public.user_subscriptions (plan_tier, status);

CREATE TABLE IF NOT EXISTS public.payment_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_tier text NOT NULL
    CHECK (plan_tier IN ('pro_monthly', 'yearly_career')),
  amount_paise integer NOT NULL CHECK (amount_paise > 0),
  currency text NOT NULL DEFAULT 'INR',
  status text NOT NULL DEFAULT 'created'
    CHECK (status IN ('created', 'paid', 'failed', 'refunded')),
  provider text NOT NULL DEFAULT 'razorpay',
  razorpay_order_id text NOT NULL UNIQUE,
  razorpay_payment_id text UNIQUE,
  razorpay_signature text,
  receipt text NOT NULL,
  webhook_event_id text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS payment_orders_user_created_idx
  ON public.payment_orders (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS payment_orders_status_idx
  ON public.payment_orders (status);

CREATE TABLE IF NOT EXISTS public.usage_quotas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  period_key text NOT NULL,
  skill_maps_generated integer NOT NULL DEFAULT 0 CHECK (skill_maps_generated >= 0),
  ai_chat_turns integer NOT NULL DEFAULT 0 CHECK (ai_chat_turns >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, period_key)
);

CREATE INDEX IF NOT EXISTS usage_quotas_user_period_idx
  ON public.usage_quotas (user_id, period_key);

-- Monotonic guard: authenticated clients can increment usage counters via RLS,
-- but can never decrease or reset them (only service_role can adjust/reset).
CREATE OR REPLACE FUNCTION public.guard_usage_quotas_monotonic()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') THEN
    IF NEW.skill_maps_generated < OLD.skill_maps_generated THEN
      RAISE EXCEPTION 'Usage counters cannot be decremented by client role';
    END IF;
    IF NEW.ai_chat_turns < OLD.ai_chat_turns THEN
      RAISE EXCEPTION 'Chat counters cannot be decremented by client role';
    END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS usage_quotas_monotonic_trg ON public.usage_quotas;
CREATE TRIGGER usage_quotas_monotonic_trg
  BEFORE UPDATE ON public.usage_quotas
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_usage_quotas_monotonic();

-- Enable strict Row Level Security on all billing & quota tables
ALTER TABLE public.user_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_quotas ENABLE ROW LEVEL SECURITY;

-- Grants: authenticated users can read their own billing records and read/increment own usage
REVOKE ALL ON public.user_subscriptions FROM anon, authenticated;
REVOKE ALL ON public.payment_orders FROM anon, authenticated;
REVOKE ALL ON public.usage_quotas FROM anon, authenticated;

GRANT SELECT ON public.user_subscriptions TO authenticated;
GRANT SELECT ON public.payment_orders TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.usage_quotas TO authenticated;

-- RLS policies using cached (select auth.uid())
DROP POLICY IF EXISTS "Users read own subscription" ON public.user_subscriptions;
CREATE POLICY "Users read own subscription"
  ON public.user_subscriptions
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users read own payment orders" ON public.payment_orders;
CREATE POLICY "Users read own payment orders"
  ON public.payment_orders
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users read own usage quotas" ON public.usage_quotas;
CREATE POLICY "Users read own usage quotas"
  ON public.usage_quotas
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users insert own usage quotas" ON public.usage_quotas;
CREATE POLICY "Users insert own usage quotas"
  ON public.usage_quotas
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users update own usage quotas" ON public.usage_quotas;
CREATE POLICY "Users update own usage quotas"
  ON public.usage_quotas
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);
